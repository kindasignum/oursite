package __PACKAGE__;

import android.app.Notification;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;

import androidx.core.app.NotificationManagerCompat;

import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;

/**
 * Служба, пока идут таймеры: раз в секунду обновляет уведомление (сколько осталось, линия прогресса).
 * Сигнал по окончании подаёт будильник (TimerAlarmReceiver); здесь он дублируется на случай, если будильник не сработал.
 */
public class TimerService extends Service {
    private final Handler handler = new Handler(Looper.getMainLooper());
    private boolean running = false;
    private boolean foreground = false;
    private int foregroundId = 0;

    private final Runnable tick = new Runnable() {
        @Override
        public void run() {
            if (refresh() == 0) {
                finish();
            } else if (running) {
                handler.postDelayed(this, 1000);
            }
        }
    };

    static void ensure(Context c) {
        Intent i = new Intent(c, TimerService.class);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) c.startForegroundService(i);
        else c.startService(i);
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        TimerNotifications.ensureChannels(this);
        if (refresh() == 0) {
            finish();
            return START_NOT_STICKY;
        }
        if (!running) {
            running = true;
            handler.postDelayed(tick, 1000);
        }
        return START_STICKY;
    }

    private void startFg(int id, Notification n) {
        if (Build.VERSION.SDK_INT >= 34) {
            startForeground(id, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        } else {
            startForeground(id, n);
        }
        foreground = true;
        foregroundId = id;
    }

    /** Обновляет уведомления. Возвращает, сколько таймеров ещё идёт. */
    private int refresh() {
        long now = System.currentTimeMillis();
        List<TimerData> active = new ArrayList<>();
        List<TimerData> gone = new ArrayList<>();
        for (TimerData t : TimerStore.all(this)) {
            if (t.end <= now) gone.add(t);
            else active.add(t);
        }
        Collections.sort(active, new Comparator<TimerData>() {
            @Override
            public int compare(TimerData a, TimerData b) {
                return Long.compare(a.end, b.end);
            }
        });
        NotificationManagerCompat nm = NotificationManagerCompat.from(this);
        if (!active.isEmpty()) {
            TimerData first = active.get(0);
            startFg(TimerNotifications.ongoingId(first.id), TimerNotifications.ongoing(this, first, now));
            for (int k = 1; k < active.size(); k++) {
                TimerData t = active.get(k);
                try {
                    nm.notify(TimerNotifications.ongoingId(t.id), TimerNotifications.ongoing(this, t, now));
                } catch (SecurityException ignored) {
                }
            }
        }
        for (TimerData t : gone) {
            if (TimerStore.take(this, t.id) != null) TimerNotifications.done(this, t);
            nm.cancel(TimerNotifications.ongoingId(t.id));
        }
        return active.size();
    }

    /** Таймеров больше нет: убираем уведомление и останавливаем службу. */
    private void finish() {
        running = false;
        handler.removeCallbacks(tick);
        if (!foreground) startFg(TimerNotifications.PLACEHOLDER_ID, TimerNotifications.placeholder(this)); // Android требует показать уведомление после startForegroundService
        stopForeground(true);
        foreground = false;
        stopSelf();
    }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(tick);
        super.onDestroy();
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }
}
