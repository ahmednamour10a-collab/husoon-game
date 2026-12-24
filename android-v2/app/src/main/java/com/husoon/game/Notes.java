package com.husoon.game;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.util.Log;
import org.json.JSONArray;
import org.json.JSONObject;

/* مواعيد محلية بلا سيرفر. غير دقيقة عمداً (بلا إذن المنبّه الدقيق)، وتضيع إذا أُعيد تشغيل الهاتف. */
final class Notes {
    static final int MAX = 8;

    private static PendingIntent intent(Context c, int id, String text) {
        Intent i = new Intent(c, NoteReceiver.class).putExtra("id", id).putExtra("text", text);
        return PendingIntent.getBroadcast(c, id, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void cancel(Context c) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        for (int id = 1; id <= MAX; id++) am.cancel(intent(c, id, ""));
        ((NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE)).cancelAll();
    }

    static void schedule(Context c, String json) {
        cancel(c);
        try {
            JSONArray a = new JSONArray(json);
            AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
            for (int k = 0; k < a.length() && k < MAX; k++) {
                JSONObject n = a.getJSONObject(k);
                am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, n.getLong("at"), intent(c, k + 1, n.getString("text")));
            }
            Log.i("HUSOON", "NOTES " + a.length());
        } catch (Exception e) {
            Log.i("HUSOON", "NOTES error " + e);
        }
    }
}
