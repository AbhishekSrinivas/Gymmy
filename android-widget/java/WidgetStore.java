package com.abhishek.gymmy;

import android.content.Context;
import android.content.SharedPreferences;
import org.json.JSONArray;
import org.json.JSONObject;

/** What the widgets know: the app's last snapshot and water taps it has not read yet. */
final class WidgetStore {
    private static SharedPreferences prefs(Context c) {
        return c.getSharedPreferences("gymmy_widget", 0);
    }

    static synchronized void setData(Context c, String data) {
        prefs(c).edit().putString("data", data).commit();
    }

    static synchronized JSONObject data(Context c) {
        try {
            return new JSONObject(prefs(c).getString("data", "{}"));
        } catch (Exception e) {
            return new JSONObject();
        }
    }

    static synchronized JSONArray pending(Context c) {
        try {
            return new JSONArray(prefs(c).getString("pending", "[]"));
        } catch (Exception e) {
            return new JSONArray();
        }
    }

    static synchronized void addWater(Context c, int ml) {
        try {
            JSONArray list = pending(c);
            list.put(new JSONObject().put("t", System.currentTimeMillis()).put("ml", ml));
            prefs(c).edit().putString("pending", list.toString()).commit();
        } catch (Exception ignored) {
        }
    }

    static synchronized String takePending(Context c) {
        String list = prefs(c).getString("pending", "[]");
        prefs(c).edit().remove("pending").commit();
        return list;
    }
}
