package __PACKAGE__;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;

/** Будильник системы: сработает в нужную секунду, даже если приложение закрыто. */
final class TimerScheduler {
    static final String ACTION_DONE = "__PACKAGE__.TIMER_DONE";

    private TimerScheduler() {}

    private static PendingIntent intentFor(Context c, String id) {
        Intent i = new Intent(c, TimerAlarmReceiver.class)
                .setAction(ACTION_DONE)
                .setData(Uri.parse("timer://" + Uri.encode(id)))
                .putExtra("id", id);
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void schedule(Context c, TimerData t) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am == null) return;
        PendingIntent pi = intentFor(c, t.id);
        boolean exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || am.canScheduleExactAlarms();
        try {
            if (exact) am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t.end, pi);
            else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t.end, pi);
        } catch (SecurityException e) {
            am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, t.end, pi);
        }
    }

    static void cancel(Context c, String id) {
        AlarmManager am = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        if (am != null) am.cancel(intentFor(c, id));
    }
}
