package __PACKAGE__;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

import androidx.core.app.NotificationManagerCompat;

/** Приходит, когда таймер закончился: подаёт сигнал и убирает уведомление с прогрессом. */
public class TimerAlarmReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context context, Intent intent) {
        String id = intent == null ? null : intent.getStringExtra("id");
        if (id == null) return;
        TimerData t = TimerStore.take(context, id);
        if (t == null) return; // уже отменён или сигнал уже подан службой
        TimerNotifications.done(context, t);
        NotificationManagerCompat.from(context).cancel(TimerNotifications.ongoingId(id));
        if (TimerStore.all(context).isEmpty()) context.stopService(new Intent(context, TimerService.class));
    }
}
