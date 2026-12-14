package art.niulai.android;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import org.json.*;
import java.net.*;
import java.io.*;
import java.time.OffsetDateTime;

/** Only announces a published, newer stable release from the official HTTPS site. */
final class UpdateChecker {
    static final String SITE = "https://niulai.raaay.art";
    static final String DOWNLOAD = SITE + "/download/#versions";
    static final long CHECK_INTERVAL = 6L * 60 * 60 * 1000;
    private final Context app; private final android.content.SharedPreferences prefs;
    private final Handler main = new Handler(Looper.getMainLooper());
    private final Runnable changed; private volatile JSONObject status = new JSONObject();
    private volatile boolean busy, closed; private long checkedAt, failedAt;
    UpdateChecker(Context context, Runnable listener) { app=context.getApplicationContext(); prefs=app.getSharedPreferences("updates",0); changed=listener; }
    String current() { try { return app.getPackageManager().getPackageInfo(app.getPackageName(),0).versionName; } catch(Exception e) { return "0.0.0"; } }
    String status() {
        try { JSONObject value=new JSONObject(status.toString()); value.put("current",current());value.put("checking",busy);value.put("enabled",enabled());value.put("permission",AlertChannel.UPDATES.enabled(app));return value.toString(); }
        catch(Exception e){return "{}";}
    }
    boolean enabled() { return prefs.getBoolean("enabled",true); }
    void enabled(boolean enabled) { prefs.edit().putBoolean("enabled",enabled).apply(); }
    void refreshNotification() { if (!status.has("error")) notifyRelease(status); }
    static int compare(String a,String b) {
        if(!a.matches("\\d{1,4}\\.\\d{1,4}\\.\\d{1,4}")||!b.matches("\\d{1,4}\\.\\d{1,4}\\.\\d{1,4}"))throw new IllegalArgumentException("version");
        String[] x=a.split("\\."),y=b.split("\\.");for(int i=0;i<3;i++){int delta=Integer.compare(Integer.parseInt(x[i]),Integer.parseInt(y[i]));if(delta!=0)return delta;}return 0;
    }
    void check(boolean manual) { check(manual, null); }
    interface CheckFinished { void complete(boolean retry); }

    void check(boolean manual, CheckFinished finished) {
        long now = System.currentTimeMillis();
        if (closed || busy || !manual && (checkedAt > 0 && now - checkedAt < CHECK_INTERVAL || failedAt > 0 && now - failedAt < 300000)) {
            if (finished != null) finished.complete(false);
            return;
        }
        busy=true; changed.run();
        new Thread(()->{
            JSONObject result=new JSONObject(); HttpURLConnection connection=null;
            boolean retry = false;
            try {
                connection=(HttpURLConnection)new URL(SITE+"/updates.json").openConnection();
                connection.setConnectTimeout(12000);connection.setReadTimeout(12000);connection.setInstanceFollowRedirects(false);connection.setRequestProperty("Cache-Control","no-cache");
                int responseCode = connection.getResponseCode();
                if (responseCode != 200) {
                    retry = responseCode == 408 || responseCode == 429 || responseCode >= 500;
                    throw new IllegalStateException("HTTP " + responseCode);
                }
                ByteArrayOutputStream bytes=new ByteArrayOutputStream();try(InputStream stream=connection.getInputStream()){byte[] buffer=new byte[4096];int count;while((count=stream.read(buffer))!=-1){if(bytes.size()+count>65536)throw new IllegalStateException("size");bytes.write(buffer,0,count);}}
                JSONObject manifest=new JSONObject(bytes.toString("UTF-8"));if(manifest.getInt("schema")!=1)throw new IllegalStateException("schema");
                JSONObject entry=manifest.getJSONObject("releases").getJSONObject("android");
                if(!entry.getString("status").equals("published")||OffsetDateTime.parse(entry.getString("publishedAt")).toInstant().toEpochMilli()>System.currentTimeMillis()||!entry.getString("url").equals(DOWNLOAD))throw new IllegalStateException("release");
                JSONArray notes=entry.getJSONArray("notes");if(notes.length()>8)throw new IllegalStateException("notes");for(int i=0;i<notes.length();i++)if(!(notes.get(i) instanceof String)||notes.getString(i).length()>160)throw new IllegalStateException("note");
                result=entry;result.put("available",compare(entry.getString("version"),current())>0);result.put("checkedAt",System.currentTimeMillis());
            } catch(Exception e){
                // Retry network interruptions, throttling or server errors, not malformed manifests or other 4xx.
                retry |= e instanceof IOException;
                try{result=new JSONObject(status.toString());result.put("error","暂时无法检查更新，请稍后重试");}catch(Exception ignored){}
            }
            finally{if(connection!=null)connection.disconnect();}
            final JSONObject ready=result;
            final boolean retryLater = retry;
            main.post(() -> {
                if (closed) return;
                busy = false;
                if (ready.has("error")) failedAt = System.currentTimeMillis();
                else { checkedAt = System.currentTimeMillis(); failedAt = 0; }
                status = ready;
                changed.run();
                if (!manual && !ready.has("error")) notifyRelease(ready);
                if (finished != null) finished.complete(retryLater);
            });
        },"Niulai-update").start();
    }
    // Activity and periodic job share preferences and can finish the same release check.
    // A late callback from an older feed response must not replace a newer alert.
    private static final Object RELEASE_NOTIFICATION_LOCK = new Object();
    private void notifyRelease(JSONObject info) {
        synchronized (RELEASE_NOTIFICATION_LOCK) {
            notifyNewerRelease(info);
        }
    }
    private void notifyNewerRelease(JSONObject info) {
        String version=info.optString("version");
        if (!info.optBoolean("available") || !enabled()) return;
        String notified = prefs.getString("notified", "");
        if (!notified.isEmpty()) {
            try { if (compare(version, notified) <= 0) return; }
            catch (IllegalArgumentException invalidSavedVersion) { /* Ignore stale invalid preferences. */ }
        }
        org.json.JSONArray notes=info.optJSONArray("notes");
        String summary=notes!=null&&notes.length()>0?notes.optString(0,"点击查看新版本详情"):"点击查看新版本详情";
        if (post(1600, "牛来盯盘 "+version+" 已发布", summary)) prefs.edit().putString("notified",version).apply();
    }
    boolean testNotification() {
        return post(AlertChannel.UPDATES.testId, "牛来盯盘 · 更新通知测试", "有新的正式版时，将通过这个通知类别提醒你。");
    }
    private boolean post(int id, String title, String summary) {
        if (!AlertChannel.UPDATES.enabled(app)) return false;
        NotificationChannel channel = AlertChannel.UPDATES.get(app);
        if (channel == null) return false;
        PendingIntent open = PendingIntent.getActivity(app, id, new Intent(Intent.ACTION_VIEW, Uri.parse(DOWNLOAD)),
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification notification = new Notification.Builder(app, channel.getId())
            .setSmallIcon(app.getResources().getIdentifier("pet_notification", "drawable", app.getPackageName()))
            .setContentTitle(title).setContentText(summary).setContentIntent(open).setAutoCancel(true).build();
        try {
            app.getSystemService(NotificationManager.class).notify(id, notification);
            return true;
        } catch (SecurityException blocked) { return false; }
    }
    void close(){closed=true;main.removeCallbacksAndMessages(null);}
}
