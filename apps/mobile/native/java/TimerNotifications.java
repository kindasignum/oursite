package __PACKAGE__;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.media.AudioAttributes;
import android.media.RingtoneManager;
import android.net.Uri;
import android.os.Build;

import androidx.core.app.NotificationCompat;
import androidx.core.app.NotificationManagerCompat;

import java.util.Locale;

/** Внешний вид уведомлений таймера: «идёт» (с линией прогресса) и «готово» (со звуком). */
final class TimerNotifications {
    static final String CH_PROGRESS = "timer_progress";
    static final String CH_DONE = "timer_done";
    static final int PLACEHOLDER_ID = 9999;
    private static final int COLOR = 0xFF2F6B47;

    private TimerNotifications() {}

    static int ongoingId(String id) {
        return 10000 + (id.hashCode() & 0x7fffffff) % 40000;
    }

    static int doneId(String id) {
        return 60000 + (id.hashCode() & 0x7fffffff) % 40000;
    }

    static void ensureChannels(Context c) {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return;
        NotificationManager nm = (NotificationManager) c.getSystemService(Context.NOTIFICATION_SERVICE);
        if (nm == null) return;
        NotificationChannel p = new NotificationChannel(CH_PROGRESS, "Таймер готовки: ход", NotificationManager.IMPORTANCE_LOW);
        p.setDescription("Сколько осталось до конца таймера");
        p.setShowBadge(false);
        nm.createNotificationChannel(p);
        NotificationChannel d = new NotificationChannel(CH_DONE, "Таймер готовки: готово", NotificationManager.IMPORTANCE_HIGH);
        d.setDescription("Сигнал, когда таймер закончился");
        d.enableVibration(true);
        d.setVibrationPattern(new long[]{0, 400, 200, 400, 200, 600});
        Uri sound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
        if (sound == null) sound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_NOTIFICATION);
        AudioAttributes attrs = new AudioAttributes.Builder()
                .setUsage(AudioAttributes.USAGE_ALARM)
                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                .build();
        d.setSound(sound, attrs);
        nm.createNotificationChannel(d);
    }

    private static int smallIcon(Context c) {
        int id = c.getResources().getIdentifier("ic_stat_kitchen", "drawable", c.getPackageName());
        return id != 0 ? id : c.getApplicationInfo().icon;
    }

    private static PendingIntent openApp(Context c) {
        Intent i = c.getPackageManager().getLaunchIntentForPackage(c.getPackageName());
        if (i == null) i = new Intent();
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        return PendingIntent.getActivity(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static String fmt(long ms) {
        long s = (Math.max(0, ms) + 999) / 1000;
        long h = s / 3600, m = (s % 3600) / 60, sec = s % 60;
        if (h > 0) return String.format(Locale.US, "%d:%02d:%02d", h, m, sec);
        return String.format(Locale.US, "%d:%02d", m, sec);
    }

    /** Висящее уведомление: название, шаг, сколько осталось и линия прогресса. */
    static Notification ongoing(Context c, TimerData t, long now) {
        long total = Math.max(1L, t.end - t.start);
        long left = Math.max(0L, t.end - now);
        int max = 1000;
        int progress = (int) Math.min((long) max, Math.max(0L, (total - left) * max / total));
        String line = (t.text.isEmpty() ? "" : t.text + " · ") + "осталось " + fmt(left);
        return new NotificationCompat.Builder(c, CH_PROGRESS)
                .setSmallIcon(smallIcon(c))
                .setColor(COLOR)
                .setContentTitle(t.title)
                .setContentText(line)
                .setProgress(max, progress, false)
                .setOngoing(true)
                .setOnlyAlertOnce(true)
                .setShowWhen(false)
                .setCategory(NotificationCompat.CATEGORY_PROGRESS)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
                .setContentIntent(openApp(c))
                .build();
    }

    static Notification placeholder(Context c) {
        return new NotificationCompat.Builder(c, CH_PROGRESS)
                .setSmallIcon(smallIcon(c))
                .setColor(COLOR)
                .setContentTitle("Таймер готовки")
                .setOngoing(true)
                .setPriority(NotificationCompat.PRIORITY_LOW)
                .setForegroundServiceBehavior(NotificationCompat.FOREGROUND_SERVICE_IMMEDIATE)
                .build();
    }

    /** «Таймер завершён»: со звуком и вибрацией, пропадает по нажатию. */
    static void done(Context c, TimerData t) {
        ensureChannels(c);
        Uri sound = RingtoneManager.getDefaultUri(RingtoneManager.TYPE_ALARM);
        NotificationCompat.Builder b = new NotificationCompat.Builder(c, CH_DONE)
                .setSmallIcon(smallIcon(c))
                .setColor(COLOR)
                .setContentTitle("Таймер завершён")
                .setContentText(t.title + (t.text.isEmpty() ? "" : " · " + t.text))
                .setAutoCancel(true)
                .setOnlyAlertOnce(true)
                .setCategory(NotificationCompat.CATEGORY_ALARM)
                .setPriority(NotificationCompat.PRIORITY_HIGH)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setContentIntent(openApp(c));
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) {
            b.setSound(sound);
            b.setVibrate(new long[]{0, 400, 200, 400, 200, 600});
        }
        try {
            NotificationManagerCompat.from(c).notify(doneId(t.id), b.build());
        } catch (SecurityException ignored) {
            // нет разрешения на уведомления: пользователь отключил их в настройках телефона
        }
    }
}
