package __PACKAGE__;

import android.content.Context;
import android.content.SharedPreferences;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.util.ArrayList;
import java.util.List;

/** Список запущенных таймеров. Лежит в памяти телефона, поэтому переживает перезапуск службы и закрытие приложения. */
final class TimerStore {
    private static final String PREF = "cook_timers";
    private static final String KEY = "list";

    private TimerStore() {}

    private static SharedPreferences prefs(Context c) {
        return c.getApplicationContext().getSharedPreferences(PREF, Context.MODE_PRIVATE);
    }

    static synchronized List<TimerData> all(Context c) {
        List<TimerData> out = new ArrayList<>();
        try {
            JSONArray a = new JSONArray(prefs(c).getString(KEY, "[]"));
            for (int i = 0; i < a.length(); i++) {
                TimerData t = TimerData.fromJson(a.getJSONObject(i));
                if (!t.id.isEmpty()) out.add(t);
            }
        } catch (JSONException ignored) {
        }
        return out;
    }

    private static void save(Context c, List<TimerData> list) {
        JSONArray a = new JSONArray();
        try {
            for (TimerData t : list) a.put(t.toJson());
        } catch (JSONException ignored) {
        }
        prefs(c).edit().putString(KEY, a.toString()).apply();
    }

    static synchronized void put(Context c, TimerData t) {
        List<TimerData> l = all(c);
        for (int i = l.size() - 1; i >= 0; i--) if (l.get(i).id.equals(t.id)) l.remove(i);
        l.add(t);
        save(c, l);
    }

    static synchronized TimerData get(Context c, String id) {
        for (TimerData t : all(c)) if (t.id.equals(id)) return t;
        return null;
    }

    /** Достаёт таймер и удаляет его. Возвращает null, если таймера уже нет: так сигнал по окончании подаётся ровно один раз. */
    static synchronized TimerData take(Context c, String id) {
        List<TimerData> l = all(c);
        TimerData found = null;
        for (int i = l.size() - 1; i >= 0; i--) {
            if (l.get(i).id.equals(id)) {
                found = l.remove(i);
            }
        }
        if (found != null) save(c, l);
        return found;
    }

    static synchronized void clear(Context c) {
        prefs(c).edit().remove(KEY).apply();
    }
}
