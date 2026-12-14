package art.niulai.android;
import android.app.*;
import android.appwidget.AppWidgetManager;
import android.content.*;
import android.graphics.Color;
import android.net.Uri;
import android.os.*;
import android.provider.Settings;
import android.view.*;
import android.webkit.*;
import android.widget.Toast;
import android.widget.FrameLayout;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private static final String OPEN_FROM_COVER = "art.niulai.OPEN_FROM_COVER";
    static final String OPEN_WIDGET_STOCK = "art.niulai.OPEN_WIDGET_STOCK";
    private static final int REQUEST_NOTIFICATIONS = 77;
    private static final String NOTIFICATION_PROMPTED = "system_notification_prompted";
    private WebView web;
    private FoldFeatures foldFeatures;
    private String lastFoldLayout = "";
    private QuoteGateway gateway;
    private UpdateChecker updates;
    private Feedback feedback;
    void showFeedback() { feedback.show(); }
    private boolean nativeUpdateRequested;
    private static int visibleActivities;
    private boolean countedVisible;
    private volatile String pendingNewsStock = "";
    private synchronized String captureNewsTarget(Intent intent) {
        if (intent == null) return "";
        String code = intent.getStringExtra("news_stock");
        if (code != null) intent.removeExtra("news_stock");
        String valid = code != null && NativeMarket.valid(code) ? code : "";
        if (!valid.isEmpty()) pendingNewsStock = valid;
        return valid;
    }
    private synchronized String consumeNewsTarget() {
        String code = pendingNewsStock;
        pendingNewsStock = "";
        return code;
    }
    private void publishUpdate(){
        js("window.__niulaiUpdate && window.__niulaiUpdate("+updates.status()+")");
        if(nativeUpdateRequested && !isFinishing() && !isDestroyed())try{JSONObject info=new JSONObject(updates.status());if(!info.optBoolean("checking")){
            nativeUpdateRequested=false;
            String err = info.optString("error", "");
            StringBuilder noteText = new StringBuilder();
            org.json.JSONArray notes = info.optJSONArray("notes");
            if (notes != null) for (int i = 0; i < notes.length(); i++) {
                if (i > 0) noteText.append("\n");
                noteText.append(notes.optString(i));
            }
            String message = !err.isEmpty() ? err : info.optBoolean("available")
                ? (noteText.length() > 0 ? noteText.toString() : "发现新版本 " + info.optString("version"))
                : "当前已是最新版本 " + info.optString("current");
            new AlertDialog.Builder(this).setTitle(info.optBoolean("available")?"新版本 "+info.optString("version"):"版本更新")
                .setMessage(message)
                .setPositiveButton("查看官网",(d,w)->openExternalUrl(UpdateChecker.DOWNLOAD)).setNegativeButton("关闭",null).show();
        }}catch(Exception ignored){}
    }
    private void openExternalUrl(String url) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE)); }
        catch (RuntimeException error) { Toast.makeText(this, "请先安装浏览器", Toast.LENGTH_SHORT).show(); }
    }
    void checkUpdatesNative(){nativeUpdateRequested=true;updates.check(true);}
    String appVersion() { return updates.current(); }
    void updatePermission() { requestAlertSettings(AlertChannel.UPDATES); }

    private boolean requestNotificationPermission(boolean automatic) {
        if (requestingNotifications) return true;
        if (AlertChannel.hasPermission(this)) return false;
        String permission = android.Manifest.permission.POST_NOTIFICATIONS;
        SharedPreferences prefs = PetConfig.prefs(this);
        boolean prompted = prefs.getBoolean(NOTIFICATION_PROMPTED, false);
        boolean canAskAgain = shouldShowRequestPermissionRationale(permission);
        if (automatic ? prompted || canAskAgain : prompted && !canAskAgain) return false;
        prefs.edit().putBoolean(NOTIFICATION_PROMPTED, true).apply();
        requestingNotifications = true;
        requestPermissions(new String[]{permission}, REQUEST_NOTIFICATIONS);
        return true;
    }

    private void requestAlertSettings(AlertChannel alert) {
        if (!requestNotificationPermission(false)) openNotificationSettings(alert);
    }

    private void openNotificationSettings(AlertChannel alert) {
        NotificationChannel channel = AlertChannel.appEnabled(this) ? alert.get(this) : null;
        Intent intent = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS);
        if (channel != null) {
            intent.setAction(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS);
            intent.putExtra(Settings.EXTRA_CHANNEL_ID, channel.getId());
        }
        try { startActivity(intent.putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName())); }
        catch (RuntimeException error) { supportSettingsNative("app"); }
    }

    @Override public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (!focused || coverMode() || updates == null || isFinishing() || AlertChannel.hasPermission(this)) return;
        if (PetConfig.prefs(this).getBoolean(NOTIFICATION_PROMPTED, false)) return;
        JSONObject news = AppState.load(this).optJSONObject("news");
        if (updates.enabled() || (news != null && news.optBoolean("notifications"))) {
            requestNotificationPermission(true);
        }
    }

    private void refreshNotificationState() {
        UpdateJobService.sync(this);
        NewsJobService.schedule(this, NewsAlerts.subscribed(AppState.load(this)));
        updates.refreshNotification();
        publishUpdate();
        notifyIslandState();
        js("window.__niulaiNotificationsChanged && window.__niulaiNotificationsChanged()");
    }
    private CompatPanel panel;private int webMajor;private boolean receiverRegistered;
    private FrameLayout host;
    private int background=0xfff1f2ec;
    private final Handler main=new Handler(Looper.getMainLooper());
    private boolean pendingPet = false;
    private boolean requestingNotifications, launchPetAfterPermission;
    private AlertChannel pendingNotificationTest;
    private String requestedFeature = "pet";
    private final BroadcastReceiver petChanged = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) {
            if (i.getBooleanExtra(PetService.ISLAND_STATUS_ONLY, false)) notifyIslandState();
            else notifyPetState();
        }
    };
    protected boolean coverMode() { return false; }
    private void js(String script) { runOnUiThread(() -> { if (web != null && !isFinishing()) web.evaluateJavascript(script, null); }); }
    private void notifyIslandState() { js("window.__niulaiIslandChanged && window.__niulaiIslandChanged()"); }
    private void notifyPetState() {
        if (panel != null) panel.updatePetState();
        else js("window.__niulaiPetChanged && window.__niulaiPetChanged();window.__niulaiSettingsChanged && window.__niulaiSettingsChanged();window.__niulaiIslandChanged && window.__niulaiIslandChanged()");
    }
    @Override public void onCreate(Bundle saved) {
        super.onCreate(saved);
        selectWidgetStock(getIntent());
        captureNewsTarget(getIntent());
        updates = new UpdateChecker(this, this::publishUpdate);
        feedback = new Feedback(this);
        if(Build.VERSION.SDK_INT>=30)getWindow().setDecorFitsSystemWindows(false);
        JSONObject initialState = AppState.load(this);
        applyAppearance(coverMode() || Appearance.dark(this, initialState.optString("theme", "system")));
        int surface = background;
        if (Build.VERSION.SDK_INT >= 30) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS;
            getWindow().setAttributes(p);
        } else if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams p = getWindow().getAttributes();
            p.layoutInDisplayCutoutMode = WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(p);
        }
        if (saved != null) {
            if (pendingNewsStock.isEmpty()) pendingNewsStock = saved.getString("pendingNewsStock", "");
            pendingPet = saved.getBoolean("pendingPet");
            requestedFeature = saved.getString("feature", "pet");
            requestingNotifications = saved.getBoolean("requestingNotifications");
            launchPetAfterPermission = saved.getBoolean("launchPetAfterPermission");
            String test = saved.getString("notificationTest", "");
            for (AlertChannel channel : AlertChannel.values()) {
                if (channel.name().equals(test)) pendingNotificationTest = channel;
            }
        }
        try{
            if(coverMode() || !PetConfig.prefs(this).getBoolean("force_native",false)){
                web=new WebView(this);webMajor=AndroidCompat.webMajor(web.getSettings().getUserAgentString());
                if(webMajor<58){web.destroy();web=null;}
                // Older Chromium compositors can leave black tiles around fixed/animated layers.
                else if(webMajor<80)web.setLayerType(View.LAYER_TYPE_SOFTWARE,null);
            }
        }catch(Exception|LinkageError e){android.util.Log.w("NiulaiCompat","Using native compatibility screen",e);web=null;}
        if(web!=null){web.setBackgroundColor(surface);LocalAssets.configure(web);web.setWebViewClient(new LocalAssets(this){
            private void verifyReady(WebView view, int remainingAttempts) {
                main.postDelayed(() -> {
                    if (web != view || isFinishing()) return;
                    view.evaluateJavascript("window.__niulaiReady === true", ready -> {
                        if (web != view || isFinishing()) return;
                        if ("true".equals(ready)) android.util.Log.i("NiulaiCompat", "web_ready;chrome=" + webMajor);
                        else if (remainingAttempts > 1) verifyReady(view, remainingAttempts - 1);
                        else showCompatibilityUI();
                    });
                }, 500);
            }
            @Override public void onPageFinished(WebView view,String url){
                lastFoldLayout = "";
                publishFoldLayout();
                verifyReady(view, 8);
            }
            @Override public boolean onRenderProcessGone(WebView view,RenderProcessGoneDetail detail){if(web==view)showCompatibilityUI();return true;}
        });gateway=new QuoteGateway(script->js(script));web.addJavascriptInterface(new MarketBridge(),"NiulaiNative");installContent(web);
            foldFeatures = new FoldFeatures(this, this::publishFoldLayout);
            web.addOnLayoutChangeListener((view, l, t, r, b, oldL, oldT, oldR, oldB) -> publishFoldLayout());
        }
        else showCompatibilityUI();
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, () -> handleBack());
        IntentFilter f = new IntentFilter(PetService.CHANGED);AndroidCompat.receiver(this,petChanged,f);receiverRegistered=true;
        if(web!=null)web.loadUrl(LocalAssets.ORIGIN + "/index.html" + (coverMode() ? "#cover" : ""));
    }
    private void installContent(View child){
        host=new FrameLayout(this);host.setBackgroundColor(background);host.addView(child,new FrameLayout.LayoutParams(-1,-1));setContentView(host);
        host.setOnApplyWindowInsetsListener((v,insets)->{
            if (Build.VERSION.SDK_INT < 30) return insets;
            int types = WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime();
            android.graphics.Insets safe = insets.getInsets(types);
            FrameLayout.LayoutParams params = (FrameLayout.LayoutParams) child.getLayoutParams();
            if (params.leftMargin != safe.left || params.topMargin != safe.top
                    || params.rightMargin != safe.right || params.bottomMargin != safe.bottom) {
                params.setMargins(safe.left, safe.top, safe.right, safe.bottom);
                child.setLayoutParams(params);
            }
            return new WindowInsets.Builder(insets).setInsets(types, android.graphics.Insets.NONE).build();
        });host.requestApplyInsets();
    }
    private void publishFoldLayout() {
        if (web == null || foldFeatures == null || web.getWidth() < 1) return;
        String layout = foldFeatures.inView(web);
        if (lastFoldLayout.equals(layout)) return;
        lastFoldLayout = layout;
        js("window.__niulaiFolds && window.__niulaiFolds(" + layout + ")");
    }
    private void openMainFromCover() {
        if (!coverMode()) return;
        startActivity(new Intent(this, MainActivity.class).setAction(OPEN_FROM_COVER).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));
        finish();
    }
    private void showCompatibilityUI(){
        android.util.Log.i("NiulaiCompat","native_ui");
        if(panel!=null)return;if(foldFeatures!=null){foldFeatures.close();foldFeatures=null;}if(web!=null){web.removeJavascriptInterface("NiulaiNative");if(web.getParent() instanceof android.view.ViewGroup)((android.view.ViewGroup)web.getParent()).removeView(web);web.destroy();web=null;}if(gateway!=null){gateway.close();gateway=null;}
        if (coverMode()) {
            android.widget.Button open = new android.widget.Button(this);
            open.setText("打开牛来盯盘");
            open.setOnClickListener(view -> openMainFromCover());
            installContent(open);
        } else {
            panel=new CompatPanel(this);installContent(panel);panel.resume();
        }
    }
    void startPetWithPermission() { requestFeature("pet"); }
    void setOverlayEnabledNative(String feature, boolean enabled) {
        boolean island = "island".equals(feature);
        if (enabled) requestFeature(island ? "island" : "pet");
        else {
            if (requestedFeature.equals(island ? "island" : "pet")) {
                pendingPet = false;
                launchPetAfterPermission = false;
            }
            AppState.feature(this, island ? "islandEnabled" : "petEnabled", false);
            if (PetService.running) startService(new Intent(this, PetService.class).setAction(island ? PetService.CLOSE_ISLAND : PetService.CLOSE_PET));
            notifyPetState();
        }
    }
    private void requestFeature(String feature) {
        requestedFeature="island".equals(feature)?"island":"pet";
        boolean systemIsland = requestedFeature.equals("island") && SystemIsland.use(this, AppState.load(this));
        if (!systemIsland && !AndroidCompat.overlays(this)) {
            pendingPet = true;
            try { startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION,Uri.parse("package:"+getPackageName()))); }
            catch (Exception e) {
                pendingPet = false;
                AppState.feature(this, requestedFeature.equals("island") ? "islandEnabled" : "petEnabled", false);
                notifyPetState();
                Toast.makeText(this,"请在应用设置中允许牛来显示悬浮窗",Toast.LENGTH_LONG).show();
            }
            return;
        }
        pendingPet=false;
        if (requestNotificationPermission(false)) {
            launchPetAfterPermission = true;
            return;
        }
        if (systemIsland && !SystemIsland.notifications(this) && !AndroidCompat.overlays(this)) {
            Toast.makeText(this, "请先允许系统灵动岛通知，再开启灵动岛", Toast.LENGTH_LONG).show();
            openIslandNotificationSettings();
            return;
        }
        launchPet();
    }
    private void launchPet() {
        boolean island = requestedFeature.equals("island");
        String key = island ? "islandEnabled" : "petEnabled";
        try {
            AppState.feature(this, key, true);
            AndroidCompat.startPet(this);
        } catch (RuntimeException error) {
            AppState.feature(this, key, island ? PetService.islandShowing || PetService.systemIslandActive : PetService.petShowing);
            Toast.makeText(this, (island ? "灵动岛" : "桌宠") + "未能启动，请检查权限后重试", Toast.LENGTH_LONG).show();
        }
        notifyPetState();
    }

    private void openIslandNotificationSettings() {
        if (!AlertChannel.hasPermission(this) && requestNotificationPermission(false)) return;
        Intent settings = new Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
        if (AlertChannel.appEnabled(this)) {
            NotificationChannel channel = getSystemService(NotificationManager.class).getNotificationChannel(SystemIsland.CHANNEL);
            if (channel != null && channel.getImportance() == NotificationManager.IMPORTANCE_NONE) {
                settings = new Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                    .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName()).putExtra(Settings.EXTRA_CHANNEL_ID, SystemIsland.CHANNEL);
            } else if (Build.VERSION.SDK_INT >= 36) {
                Intent promotion = new Intent("android.settings.APP_NOTIFICATION_PROMOTION_SETTINGS")
                    .putExtra(Settings.EXTRA_APP_PACKAGE, getPackageName());
                if (promotion.resolveActivity(getPackageManager()) != null) settings = promotion;
            }
        }
        try { startActivity(settings); } catch (RuntimeException error) { supportSettingsNative("app"); }
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] grants) {
        super.onRequestPermissionsResult(code,permissions,grants);
        if (code != REQUEST_NOTIFICATIONS) return;
        requestingNotifications = false;
        if (launchPetAfterPermission) {
            launchPetAfterPermission = false;
            boolean systemIsland = requestedFeature.equals("island") && SystemIsland.use(this, AppState.load(this));
            boolean canLaunch = requestedFeature.equals("island")
                ? (systemIsland && SystemIsland.notifications(this)) || Settings.canDrawOverlays(this)
                : Settings.canDrawOverlays(this);
            if (canLaunch) launchPet();
            else {
                AppState.feature(this, requestedFeature.equals("island") ? "islandEnabled" : "petEnabled", false);
                notifyPetState();
                if (systemIsland) Toast.makeText(this, "请先允许系统灵动岛通知，再开启灵动岛", Toast.LENGTH_LONG).show();
            }
        }
        finishNotificationTest();
        if (PetService.running) sendBroadcast(new Intent(PetService.APP_VISIBLE).setPackage(getPackageName()));
        refreshNotificationState();
    }
    public class MarketBridge {
        @JavascriptInterface public String updateStatus(){return updates.status();}
        @JavascriptInterface public void checkUpdates(){runOnUiThread(()->updates.check(true));}
        @JavascriptInterface public void updateNotifications(boolean enabled){runOnUiThread(()->{
            updates.enabled(enabled);
            if (enabled && !AlertChannel.UPDATES.enabled(MainActivity.this)) updatePermission();
            refreshNotificationState();
        });}
        @JavascriptInterface public void updatePermission(){runOnUiThread(()->MainActivity.this.updatePermission());}
        @JavascriptInterface public boolean newsPermission(){return AlertChannel.NEWS.enabled(MainActivity.this);}
        @JavascriptInterface public void newsSettings(){runOnUiThread(()->requestAlertSettings(AlertChannel.NEWS));}
        @JavascriptInterface public void testNewsNotification(){runOnUiThread(() -> testNotification(AlertChannel.NEWS));}
        @JavascriptInterface public void testUpdateNotification(){runOnUiThread(() -> testNotification(AlertChannel.UPDATES));}
        @JavascriptInterface public boolean showStockNews(String code, String title, String text){return NewsAlerts.post(MainActivity.this,code,title,text);}
        @JavascriptInterface public String newsCursor(String code){return NewsAlerts.current(MainActivity.this,code);}
        @JavascriptInterface public boolean acceptNewsBatch(String code,String previous,String next,String title,String body){
            return NewsAlerts.accept(MainActivity.this,code,previous,next,title,body);
        }
        @JavascriptInterface public String newsTarget(){ return consumeNewsTarget(); }
        @JavascriptInterface public boolean openNewsArticle(String value){
            if(value==null||value.length()>4000)return false;
            try {
                java.net.URI link=java.net.URI.create(value);
                String host=link.getHost();
                if(!"https".equals(link.getScheme())||link.getUserInfo()!=null||link.getPort()!=-1||host==null
                    ||!host.matches("(?i).+\\.(?:[a-z]{2,}|xn--[a-z0-9-]+)")||host.matches("(?i).+\\.(?:local|localhost|internal|test|invalid)"))return false;
                runOnUiThread(()->{
                    try {startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse(value)).addCategory(Intent.CATEGORY_BROWSABLE));}
                    catch(ActivityNotFoundException error){Toast.makeText(MainActivity.this,"请先安装浏览器",Toast.LENGTH_SHORT).show();}
                });
                return true;
            } catch(IllegalArgumentException error){return false;}
        }
        @JavascriptInterface public void openUpdates(boolean history){runOnUiThread(()->openExternalUrl(history?UpdateChecker.SITE+"/download/updates/":UpdateChecker.DOWNLOAD));}
        @JavascriptInterface public void request(String id,String kind,String value) {
            if (id == null || !id.matches("[0-9]{1,10}")) return;
            if ("feedback".equals(kind)) runOnUiThread(() -> feedback.submit(value, (receipt, error) -> js("window.__niulaiResult(" + JSONObject.quote(id) + "," + (receipt == null ? "null" : JSONObject.quote(receipt)) + "," + (error == null ? "null" : JSONObject.quote(error)) + ")")));
            else if(gateway!=null)gateway.request(id,kind,value);
        }
        @JavascriptInterface public String restoreAppState(){return AppState.existing(MainActivity.this);}
        @JavascriptInterface public String coverQuote(String code){
            return NativeMarket.valid(code)?PetConfig.snapshot(MainActivity.this,code).toString():"{}";
        }
        @JavascriptInterface public boolean selectCoverStock(String code){return coverMode()&&AppState.select(MainActivity.this,code);}
        @JavascriptInterface public void openMain(){runOnUiThread(()->openMainFromCover());}
        @JavascriptInterface public void storeAppState(String raw){AppState.save(MainActivity.this,raw);}
        @JavascriptInterface public void compatibilityUI(){runOnUiThread(()->{PetConfig.prefs(MainActivity.this).edit().putBoolean("force_native",true).apply();showCompatibilityUI();});}
        @JavascriptInterface public void haptic() { AndroidCompat.vibrate(MainActivity.this); }
        @JavascriptInterface public void appearance(boolean dark) {runOnUiThread(()->applyAppearance(dark));}
        @JavascriptInterface public void configurePet(String raw) { if(PetConfig.configure(MainActivity.this,raw)) runOnUiThread(()->{ if(PetService.running) startService(new Intent(MainActivity.this,PetService.class).setAction(PetService.CONFIG)); StackWidgetProvider.refreshAll(MainActivity.this); }); }
        @JavascriptInterface public void publishQuote(String raw) { PetConfig.cache(MainActivity.this,raw); }
        @JavascriptInterface public void publishWatchQuotes(String raw){PetConfig.cacheWatch(MainActivity.this,raw);}
        @JavascriptInterface public String petStatus() { return PetService.petShowing?"running":Settings.canDrawOverlays(MainActivity.this)?"ready":"permission"; }
        @JavascriptInterface public void startPet() { runOnUiThread(()->startPetWithPermission()); }
        @JavascriptInterface public void previewPet(String id){runOnUiThread(()->{if(PetService.running)startService(new Intent(MainActivity.this,PetService.class).setAction("art.niulai.PREVIEW").putExtra("motion",id));else Toast.makeText(MainActivity.this,"请先开启桌宠",Toast.LENGTH_SHORT).show();});}
        @JavascriptInterface public void stopPet() { setOverlayEnabled("pet",false); }
        @JavascriptInterface public void setOverlayEnabled(String feature,boolean enabled){runOnUiThread(()->setOverlayEnabledNative(feature,enabled));}
        @JavascriptInterface public boolean systemDark(){return Appearance.systemDark(MainActivity.this);}
        @JavascriptInterface public boolean cameraInteractionReady(){return FrontCameraService.connected != null;}
        @JavascriptInterface public String islandStatus(){return SystemIsland.status(MainActivity.this).toString();}
        @JavascriptInterface public void islandOverlaySettings(){runOnUiThread(()->{
            try { startActivity(new Intent(Settings.ACTION_MANAGE_OVERLAY_PERMISSION, Uri.parse("package:" + getPackageName()))); }
            catch (RuntimeException error) { supportSettingsNative("app"); }
        });}
        @JavascriptInterface public void islandSettings(){runOnUiThread(MainActivity.this::openIslandNotificationSettings);}
        @JavascriptInterface public void cameraInteractionSettings(){runOnUiThread(()->{
            try { Intent settings = new Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS); startActivity(settings); }
            catch (RuntimeException error) { Toast.makeText(MainActivity.this,"请在系统无障碍设置中开启牛来前摄交互",Toast.LENGTH_LONG).show(); }
        });}
        @JavascriptInterface public String muyuCounts(){return MuyuStore.read(MainActivity.this).toString();}
        @JavascriptInterface public String tapMuyu(){return MuyuStore.tap(MainActivity.this).toString();}
        @JavascriptInterface public String newMuyuRound(){return MuyuStore.newRound(MainActivity.this).toString();}
        @JavascriptInterface public void previewIsland(){runOnUiThread(()->{if(PetService.islandShowing || PetService.systemIslandActive)startService(new Intent(MainActivity.this,PetService.class).setAction("art.niulai.ISLAND_PREVIEW"));else Toast.makeText(MainActivity.this,"请先开启灵动岛",Toast.LENGTH_SHORT).show();});}
        @JavascriptInterface public void goHome() { runOnUiThread(()->goHomeNative()); }
        @JavascriptInterface public void pinWidget() {runOnUiThread(()->pinWidgetNative());}
        @JavascriptInterface public String deviceInfo() { try { JSONObject o=new JSONObject(); o.put("brand",Build.MANUFACTURER); o.put("model",Build.MODEL); o.put("sdk",Build.VERSION.SDK_INT);o.put("android",Build.VERSION.RELEASE); o.put("overlay",Settings.canDrawOverlays(MainActivity.this)); return o.toString(); }catch(Exception e){return "{}";} }
        @JavascriptInterface public void supportSettings(String kind) {runOnUiThread(()->supportSettingsNative(kind));}
    }
    private void testNotification(AlertChannel channel) {
        pendingNotificationTest = channel;
        if (channel.enabled(this)) finishNotificationTest();
        else requestAlertSettings(channel);
    }
    private void finishNotificationTest() {
        if (pendingNotificationTest == null || requestingNotifications) return;
        AlertChannel channel = pendingNotificationTest;
        pendingNotificationTest = null;
        boolean news = channel == AlertChannel.NEWS;
        String name = news ? "新闻" : "版本更新";
        if (!channel.enabled(this)) {
            showTestResult(channel, AlertChannel.appEnabled(this)
                ? "请在系统通知设置中允许“" + name + "”通知。" : "请先允许牛来发送通知。");
            return;
        }
        boolean sent = news ? NewsAlerts.post(this, "", "牛来盯盘 · 新闻通知", "关注的股票出现新消息时会在这里提醒。")
            : updates.testNotification();
        if (!sent) {
            showTestResult(channel, name + "测试通知发送失败，请检查系统通知设置。");
            return;
        }
        // Android queues notify() asynchronously. Confirm the item reached the notification shade.
        main.postDelayed(() -> {
            boolean active = channel.hasActiveTest(this);
            showTestResult(channel, active ? name + "测试通知已出现在通知栏。"
                : "未在通知栏查到" + name + "测试通知。若未手动清除，请检查系统通知设置。");
        }, 800);
    }
    private void showTestResult(AlertChannel channel, String message) {
        Toast.makeText(this, message, Toast.LENGTH_LONG).show();
        js("window.__niulaiNotificationTest && window.__niulaiNotificationTest("
            + JSONObject.quote(channel.name()) + "," + JSONObject.quote(message) + ")");
    }
    void goHomeNative(){
        try { startActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME).setFlags(Intent.FLAG_ACTIVITY_NEW_TASK)); }
        catch (RuntimeException error) { moveTaskToBack(true); }
    }
    void applyAppearance(boolean dark) {
        if (coverMode()) dark = true;
        background = dark ? (coverMode() ? 0xff141b18 : 0xff191f1b) : 0xfff1f2ec;
        getWindow().setStatusBarColor(background);
        getWindow().setNavigationBarColor(background);
        if (host != null) host.setBackgroundColor(background);
        if (web != null) web.setBackgroundColor(background);
        getWindow().getDecorView().setSystemUiVisibility(dark ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
        if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);
        if (Build.VERSION.SDK_INT >= 30) {
            WindowInsetsController controller = getWindow().getInsetsController();
            int lightBars = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
            if (controller != null) controller.setSystemBarsAppearance(dark ? 0 : lightBars, lightBars);
        }
    }
    void pinWidgetNative(){AppWidgetManager m=getSystemService(AppWidgetManager.class);try{if(m.isRequestPinAppWidgetSupported()){m.requestPinAppWidget(new ComponentName(this,StackWidgetProvider.class),null,null);Toast.makeText(this,"请在系统弹窗中确认添加",Toast.LENGTH_LONG).show();return;}}catch(RuntimeException ignored){}Toast.makeText(this,"请长按桌面空白处，进入小组件，找到牛来盯盘",Toast.LENGTH_LONG).show();}
    void supportSettingsNative(String kind){try{startActivity("battery".equals(kind)?new Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS):new Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS,Uri.parse("package:"+getPackageName())));}catch(Exception e){Toast.makeText(this,"请在系统设置中搜索牛来盯盘",Toast.LENGTH_LONG).show();}}
    @Override protected void onStart() {
        super.onStart();
        if (!countedVisible) {
            countedVisible = true;
            visibleActivities++;
        }
        PetService.appVisible = true;
        sendBroadcast(new Intent(PetService.APP_VISIBLE).setPackage(getPackageName()));
    }
    @Override protected void onResume() {
        super.onResume();
        if (updates != null) {
            updates.check(false);
            refreshNotificationState();
            finishNotificationTest();
        }
        JSONObject resumeState = AppState.load(this);
        PetService.appVisible = true;
        boolean systemReady = resumeState.optBoolean("islandEnabled") && SystemIsland.use(this, resumeState) && SystemIsland.notifications(this);
        if (!pendingPet && !PetService.running
                && (AndroidCompat.overlays(this) && (resumeState.optBoolean("petEnabled") || resumeState.optBoolean("islandEnabled")) || systemReady)) {
            try { AndroidCompat.startPet(this); }
            catch (RuntimeException error) { android.util.Log.w("NiulaiPet", "Cannot restore floating features", error); }
        }
        StackWidgetProvider.refreshAll(this);
        js("window.__niulaiSystemTheme && window.__niulaiSystemTheme()");
        if (panel != null) panel.resume();
        if (gateway != null) gateway.setActive(true);
        if (web != null) {
            web.onResume();
            js("window.__niulaiLifecycle && window.__niulaiLifecycle(true)");
        }
        notifyPetState();
        if (pendingPet) {
            pendingPet = false;
            if (AndroidCompat.overlays(this)) requestFeature(requestedFeature);
            else {
                AppState.feature(this, requestedFeature.equals("island") ? "islandEnabled" : "petEnabled", false);
                notifyPetState();
            }
        }
    }
    private boolean selectWidgetStock(Intent intent){
        return intent!=null&&OPEN_WIDGET_STOCK.equals(intent.getAction())&&AppState.select(this,intent.getStringExtra("widget_stock"));
    }
    @Override protected void onNewIntent(Intent intent){
        super.onNewIntent(intent);setIntent(intent);
        if(selectWidgetStock(intent)||OPEN_FROM_COVER.equals(intent.getAction()))js("window.__niulaiOpenMain && window.__niulaiOpenMain()");
        String newsCode = captureNewsTarget(intent);
        if(!newsCode.isEmpty())js("if(window.__niulaiNewsTarget) window.__niulaiNewsTarget(window.NiulaiNative.newsTarget())");
        if(pendingPet&&AndroidCompat.overlays(this)){pendingPet=false;requestFeature(requestedFeature);}
    }
    @Override protected void onPause() {if(panel!=null)panel.pause();if(gateway!=null)gateway.setActive(false);if(web!=null){js("window.__niulaiLifecycle && window.__niulaiLifecycle(false)");web.onPause();}super.onPause(); }
    @Override protected void onStop() {
        if (countedVisible) {
            countedVisible = false;
            visibleActivities = Math.max(0, visibleActivities - 1);
        }
        PetService.appVisible = visibleActivities > 0;
        sendBroadcast(new Intent(PetService.APP_VISIBLE).setPackage(getPackageName()));
        super.onStop();
    }
    @Override public void onConfigurationChanged(android.content.res.Configuration configuration){super.onConfigurationChanged(configuration);JSONObject state=AppState.load(this);applyAppearance(Appearance.dark(this,state.optString("theme","system")));if(panel!=null)panel.refreshAppearance();js("window.__niulaiSystemTheme && window.__niulaiSystemTheme()");StackWidgetProvider.refreshAll(this);}
    @Override public void onBackPressed(){handleBack();}
    private void handleBack(){if(web==null){moveTaskToBack(true);return;}web.evaluateJavascript("window.__niulaiBack && window.__niulaiBack()",value->{if(!"true".equals(value))moveTaskToBack(true);});}
    @Override protected void onSaveInstanceState(Bundle out) {
        out.putString("pendingNewsStock", pendingNewsStock);
        out.putBoolean("pendingPet", pendingPet);
        out.putString("feature", requestedFeature);
        out.putBoolean("requestingNotifications", requestingNotifications);
        out.putBoolean("launchPetAfterPermission", launchPetAfterPermission);
        if (pendingNotificationTest != null) out.putString("notificationTest", pendingNotificationTest.name());
        super.onSaveInstanceState(out);
    }
    @Override protected void onDestroy(){if(countedVisible){countedVisible=false;visibleActivities=Math.max(0,visibleActivities-1);PetService.appVisible=visibleActivities>0;}main.removeCallbacksAndMessages(null);if(foldFeatures!=null)foldFeatures.close();if(updates!=null)updates.close();if(feedback!=null)feedback.close();if(receiverRegistered)unregisterReceiver(petChanged);if(panel!=null)panel.close();if(gateway!=null)gateway.close();if(web!=null){web.removeJavascriptInterface("NiulaiNative");web.destroy();web=null;}super.onDestroy();}
}
