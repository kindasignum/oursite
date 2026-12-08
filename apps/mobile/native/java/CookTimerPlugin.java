package __PACKAGE__;

import android.content.Context;

import androidx.core.app.NotificationManagerCompat;

import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

import java.util.List;

/** Мост между сайтом и системой: запустить таймер, отменить один, отменить все. */
@CapacitorPlugin(name = "CookTimer")
public class CookTimerPlugin extends Plugin {

    @PluginMethod
    public void start(PluginCall call) {
        JSObject d = call.getData();
        String id = d.optString("id", "");
        long end = d.optLong("end", 0);
        long start = d.optLong("start", 0);
        if (id.isEmpty() || end <= System.currentTimeMillis()) {
            call.reject("Некорректный таймер");
            return;
        }
        Context c = getContext();
        TimerData t = new TimerData(id, d.optString("title", "Таймер"), d.optString("text", ""),
                start > 0 ? start : System.currentTimeMillis(), end);
        TimerNotifications.ensureChannels(c);
        TimerStore.put(c, t);
        TimerScheduler.schedule(c, t);
        try {
            TimerService.ensure(c);
        } catch (RuntimeException e) {
            // приложение в фоне: систему не пускает запустить службу. Сигнал по окончании всё равно сработает (будильник).
        }
        call.resolve();
    }

    @PluginMethod
    public void cancel(PluginCall call) {
        String id = call.getData().optString("id", "");
        Context c = getContext();
        if (!id.isEmpty()) {
            TimerScheduler.cancel(c, id);
            TimerStore.take(c, id);
            NotificationManagerCompat.from(c).cancel(TimerNotifications.ongoingId(id));
            refreshService(c);
        }
        call.resolve();
    }

    @PluginMethod
    public void cancelAll(PluginCall call) {
        Context c = getContext();
        List<TimerData> all = TimerStore.all(c);
        for (TimerData t : all) {
            TimerScheduler.cancel(c, t.id);
            NotificationManagerCompat.from(c).cancel(TimerNotifications.ongoingId(t.id));
        }
        TimerStore.clear(c);
        c.stopService(new android.content.Intent(c, TimerService.class));
        call.resolve();
    }

    /** Служба сама пересчитает, какие таймеры остались (и остановится, если их нет). */
    private void refreshService(Context c) {
        try {
            if (TimerStore.all(c).isEmpty()) c.stopService(new android.content.Intent(c, TimerService.class));
            else TimerService.ensure(c);
        } catch (RuntimeException ignored) {
        }
    }
}
