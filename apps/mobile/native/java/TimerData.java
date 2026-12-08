package __PACKAGE__;

import org.json.JSONException;
import org.json.JSONObject;

/** Один запущенный таймер готовки. */
final class TimerData {
    final String id;
    final String title;
    final String text;
    final long start;
    final long end;

    TimerData(String id, String title, String text, long start, long end) {
        this.id = id;
        this.title = title;
        this.text = text;
        this.start = start;
        this.end = end;
    }

    JSONObject toJson() throws JSONException {
        JSONObject o = new JSONObject();
        o.put("id", id);
        o.put("title", title);
        o.put("text", text);
        o.put("start", start);
        o.put("end", end);
        return o;
    }

    static TimerData fromJson(JSONObject o) {
        return new TimerData(o.optString("id", ""), o.optString("title", "Таймер"), o.optString("text", ""),
                o.optLong("start", 0), o.optLong("end", 0));
    }
}
