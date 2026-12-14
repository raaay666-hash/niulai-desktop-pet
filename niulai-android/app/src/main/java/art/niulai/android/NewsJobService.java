package art.niulai.android;

import android.app.job.JobInfo;
import android.app.job.JobParameters;
import android.app.job.JobScheduler;
import android.app.job.JobService;
import android.content.ComponentName;
import android.content.Context;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.webkit.*;
import java.io.ByteArrayInputStream;

public final class NewsJobService extends JobService {
    static final int ID = 0x4e01;
    private static final String PAGE = LocalAssets.ORIGIN + "/news-job.html";
    private final Handler main = new Handler(Looper.getMainLooper());
    private Run current;

    static void schedule(Context context, boolean enabled) {
        JobScheduler scheduler = context.getSystemService(JobScheduler.class);
        if (!enabled) {
            if (scheduler.getPendingJob(ID) != null) scheduler.cancel(ID);
            return;
        }
        if (scheduler.getPendingJob(ID) != null) return;
        JobInfo job = new JobInfo.Builder(ID, new ComponentName(context, NewsJobService.class))
            .setRequiredNetworkType(JobInfo.NETWORK_TYPE_ANY)
            .setPeriodic(15 * 60_000L).setPersisted(true).build();
        try {
            if (scheduler.schedule(job) != JobScheduler.RESULT_SUCCESS) Log.w("NiulaiNews", "Android declined the news job");
        } catch (IllegalStateException | IllegalArgumentException | SecurityException error) {
            Log.w("NiulaiNews", "Cannot schedule news job", error);
        }
    }

    @Override public boolean onStartJob(JobParameters params) {
        if (!NewsAlerts.subscribed(AppState.load(this)) || !AlertChannel.NEWS.enabled(this)) return false;
        Run run = new Run(params);
        current = run;
        try {
            run.start();
            return true;
        } catch (RuntimeException | LinkageError error) {
            Log.w("NiulaiNews", "Cannot start background news reader", error);
            run.close();
            current = null;
            return false;
        }
    }

    @Override public boolean onStopJob(JobParameters params) {
        if (current != null) current.close();
        current = null;
        return NewsAlerts.subscribed(AppState.load(this));
    }

    @Override public void onDestroy() {
        if (current != null) current.close();
        current = null;
        super.onDestroy();
    }

    // One local worker per job. It has no Activity controls, article navigation or arbitrary network bridge.
    private final class Run {
        private final JobParameters params;
        private final Runnable timeout = () -> finish(true);
        private volatile boolean stopped;
        private WebView web;
        private final QuoteGateway gateway = new QuoteGateway(script -> main.post(() -> {
            if (!stopped && web != null) web.evaluateJavascript(script, null);
        }));

        Run(JobParameters params) { this.params = params; }

        void start() {
            web = new WebView(NewsJobService.this);
            LocalAssets.configure(web);
            web.getSettings().setDomStorageEnabled(false);
            web.setWebViewClient(new LocalAssets(NewsJobService.this) {
                @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                    String url = request.getUrl().toString();
                    if (PAGE.equals(url) || (LocalAssets.ORIGIN + "/news-job.js").equals(url) || (LocalAssets.ORIGIN + "/compat.js").equals(url))
                        return super.shouldInterceptRequest(view, request);
                    return new WebResourceResponse("text/plain", "UTF-8", 403, "Forbidden", null, new ByteArrayInputStream(new byte[0]));
                }
                @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                    main.post(() -> finish(true));
                    return true;
                }
            });
            web.addJavascriptInterface(new Bridge(this), "NiulaiNative");
            main.postDelayed(timeout, 8 * 60_000L);
            web.loadUrl(PAGE);
        }

        void finish(boolean retry) {
            if (current != this || stopped) return;
            current = null;
            close();
            jobFinished(params, retry);
        }

        void close() {
            synchronized (this) { stopped = true; }
            gateway.close();
            main.removeCallbacks(timeout);
            if (web != null) {
                web.removeJavascriptInterface("NiulaiNative");
                web.destroy();
                web = null;
            }
        }
    }

    public final class Bridge {
        private final Run run;
        private Bridge(Run run) { this.run = run; }

        @JavascriptInterface public String restoreAppState() { return AppState.existing(NewsJobService.this); }
        @JavascriptInterface public boolean newsPermission() { return !run.stopped && AlertChannel.NEWS.enabled(NewsJobService.this); }
        @JavascriptInterface public String newsCursor(String code) { return NewsAlerts.current(NewsJobService.this, code); }

        @JavascriptInterface public void request(String id, String kind, String url) {
            synchronized (run) {
                if (!run.stopped && ("news-feed".equals(kind) || "news-translation".equals(kind))) run.gateway.request(id, kind, url);
            }
        }

        @JavascriptInterface public boolean acceptNewsBatch(String code, String previous, String next, String title, String body) {
            synchronized (run) {
                return !run.stopped && NewsAlerts.accept(NewsJobService.this, code, previous, next, title, body);
            }
        }

        @JavascriptInterface public void finishNewsJob(boolean retry) { main.post(() -> run.finish(retry)); }
    }
}
