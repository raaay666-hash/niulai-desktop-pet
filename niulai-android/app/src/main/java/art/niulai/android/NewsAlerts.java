package art.niulai.android;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

final class NewsAlerts {
    private static JSONArray follows(JSONObject state) {
        JSONObject news = state.optJSONObject("news");
        return news != null && news.optBoolean("notifications") ? news.optJSONArray("followed") : null;
    }

    static boolean subscribed(JSONObject state) {
        JSONArray codes = follows(state);
        return codes != null && codes.length() > 0;
    }

    private static JSONObject cursor(JSONObject state, String code) {
        JSONObject news = state.optJSONObject("news");
        JSONObject cursors = news == null ? null : news.optJSONObject("cursors");
        return cursors == null ? null : cursors.optJSONObject(code);
    }

    // Activities may save an older copy of the form after a background job has delivered news.
    // Keep native cursors for existing subscriptions and start new ones at the time of opt-in.
    static void reconcile(JSONObject previous, JSONObject state) throws JSONException {
        JSONObject news = state.optJSONObject("news");
        if (news == null) return;
        JSONArray codes = follows(state);
        JSONObject cursors = new JSONObject();
        long now = System.currentTimeMillis();
        for (int i = 0; codes != null && i < Math.min(12, codes.length()); i++) {
            String code = codes.optString(i);
            if (AppState.stock(state, code) == null) continue;
            JSONObject old = cursor(previous, code);
            if (subscribed(previous) && old != null && old.optLong("since", -1) >= 0 && old.optJSONArray("seen") != null) {
                cursors.put(code, old);
            } else {
                cursors.put(code, new JSONObject().put("since", now).put("seen", new JSONArray()));
            }
        }
        news.put("cursors", cursors);
    }

    static String current(Context context, String code) {
        JSONObject value = cursor(AppState.load(context), code);
        return value == null ? "null" : value.toString();
    }

    static boolean accept(Context context, String code, String previous, String next, String title, String body) {
        if (!NativeMarket.valid(code) || previous == null || next == null || title == null || body == null
                || previous.length() > 4096 || next.length() > 4096) return false;
        synchronized (AppState.class) {
            try {
                JSONObject state = AppState.load(context);
                JSONObject actual = cursor(state, code);
                if (actual == null || !subscribed(state)) return false;
                JSONObject expected = new JSONObject(previous), updated = new JSONObject(next);
                long since = actual.getLong("since");
                if (expected.getLong("since") != since || !actual.getJSONArray("seen").toString().equals(expected.getJSONArray("seen").toString())
                        || updated.getLong("since") != since) return false;
                JSONArray seen = updated.getJSONArray("seen");
                if (seen.length() > 75) return false;
                for (int i = 0; i < seen.length(); i++) if (!seen.getString(i).matches("[0-9a-f]{16}")) return false;
                if (!body.isEmpty() && !post(context, code, title, body)) return false;
                if (!actual.getJSONArray("seen").toString().equals(seen.toString())) {
                    actual.put("seen", seen);
                    // JobService can lose its process as soon as it reports completion.
                    return PetConfig.prefs(context).edit().putString("app_state", state.toString()).commit();
                }
                return true;
            } catch (JSONException error) {
                return false;
            }
        }
    }

    static boolean post(Context context, String code, String title, String text) {
        if (code == null || (!code.isEmpty() && !NativeMarket.valid(code)) || title == null || text == null
                || !AlertChannel.NEWS.enabled(context)) return false;
        NotificationChannel channel = AlertChannel.NEWS.get(context);
        if (channel == null) return false;
        Intent target = new Intent(context, MainActivity.class).putExtra("news_stock", code).addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP);
        int id = code.isEmpty() ? AlertChannel.NEWS.testId : 0x4e000000 | (code.hashCode() & 0xffffff);
        PendingIntent content = PendingIntent.getActivity(context, id, target, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        String headline = text.substring(0, Math.min(320, text.length()));
        int icon = context.getResources().getIdentifier("pet_notification", "drawable", context.getPackageName());
        Notification notification = new Notification.Builder(context, channel.getId()).setSmallIcon(icon)
            .setContentTitle(title.substring(0, Math.min(100, title.length()))).setContentText(headline)
            .setStyle(new Notification.BigTextStyle().bigText(headline)).setContentIntent(content).setAutoCancel(true).build();
        try {
            context.getSystemService(NotificationManager.class).notify(id, notification);
            return true;
        } catch (SecurityException error) {
            return false;
        }
    }
}
