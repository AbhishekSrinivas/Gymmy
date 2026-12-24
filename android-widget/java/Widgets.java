package com.abhishek.gymmy;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.view.View;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Calendar;
import java.util.Date;
import java.util.Locale;
import org.json.JSONArray;
import org.json.JSONObject;

/** Draws all five widgets. */
final class Widgets {
    static final String ACTION = "gw_action";
    static final String WATER = "com.abhishek.gymmy.WATER";
    static final String MIDNIGHT = "com.abhishek.gymmy.MIDNIGHT";
    private static final Class<?>[] ALL = {
        GlassWidget.class, WaterWidget.class, WaterBarWidget.class, WeekWidget.class, DashboardWidget.class, ActionsWidget.class
    };
    private static final int[] DAYS = {R.id.d0, R.id.d1, R.id.d2, R.id.d3, R.id.d4, R.id.d5, R.id.d6};
    private static final String[] LETTERS = {"M", "T", "W", "Th", "F", "S", "Su"};

    /** Today's total, including taps the app has not read yet. */
    static int waterNow(Context c) {
        JSONObject data = WidgetStore.data(c);
        String today = day(new Date());
        int water = today.equals(data.optString("wdate")) ? data.optInt("water", 0) : 0;
        JSONArray taps = WidgetStore.pending(c);
        for (int i = 0; i < taps.length(); i++) {
            JSONObject tap = taps.optJSONObject(i);
            if (tap != null && today.equals(day(new Date(tap.optLong("t"))))) water += tap.optInt("ml");
        }
        return Math.max(0, water);
    }

    /** Redraws just after the next midnight, so daily numbers start at zero. No special permission needed. */
    static void scheduleMidnight(Context c) {
        Calendar next = Calendar.getInstance();
        next.add(Calendar.DAY_OF_MONTH, 1);
        next.set(Calendar.HOUR_OF_DAY, 0);
        next.set(Calendar.MINUTE, 0);
        next.set(Calendar.SECOND, 5);
        Intent intent = new Intent(c, GlassWidget.class);
        intent.setAction(MIDNIGHT);
        PendingIntent pi = PendingIntent.getBroadcast(c, 0, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        AlarmManager alarms = (AlarmManager) c.getSystemService(Context.ALARM_SERVICE);
        alarms.setAndAllowWhileIdle(AlarmManager.RTC, next.getTimeInMillis(), pi);
    }

    static void refreshAll(Context c) {
        scheduleMidnight(c);
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (Class<?> type : ALL) {
            for (int id : m.getAppWidgetIds(new ComponentName(c, type))) m.updateAppWidget(id, build(c, type));
        }
    }

    static RemoteViews build(Context c, Class<?> type) {
        JSONObject data = WidgetStore.data(c);
        String today = day(new Date());
        int goal = data.optInt("goal", 1000);
        int water = waterNow(c);
        JSONObject days = data.optJSONObject("days");
        String plan = days != null && days.has(today) ? days.optString(today) : "Open Gymmy to sync";

        if (type == GlassWidget.class) {
            RemoteViews v = views(c, R.layout.gw_glass);
            v.setImageViewBitmap(R.id.glass, glass(water, goal));
            v.setContentDescription(R.id.glass, water + " of " + goal + " ml");
            water(c, v, type, R.id.minus, -250);
            water(c, v, type, R.id.add250, 250);
            open(c, v, R.id.glass, "home");
            return v;
        }
        if (type == WaterWidget.class) {
            RemoteViews v = views(c, R.layout.gw_water);
            v.setImageViewBitmap(R.id.ring, ring(water, goal));
            water(c, v, type, R.id.add250, 250);
            open(c, v, R.id.root, "home");
            return v;
        }
        if (type == WaterBarWidget.class) {
            RemoteViews v = views(c, R.layout.gw_waterbar);
            v.setTextViewText(R.id.amount, water + " of " + goal + " ml");
            v.setTextViewText(R.id.oz, Math.round(water / 29.5735) + " oz");
            v.setProgressBar(R.id.bar, goal, Math.min(water, goal), false);
            water(c, v, type, R.id.add250, 250);
            water(c, v, type, R.id.add500, 500);
            open(c, v, R.id.root, "home");
            return v;
        }
        if (type == WeekWidget.class) {
            RemoteViews v = views(c, R.layout.gw_week);
            week(v, data, today);
            v.setTextViewText(R.id.count, data.optInt("done") + " of " + data.optInt("planned") + " done");
            v.setTextViewText(R.id.plan, "Today: " + plan);
            v.setTextViewText(R.id.next, data.optString("next"));
            open(c, v, R.id.root, "home");
            return v;
        }
        if (type == DashboardWidget.class) {
            RemoteViews v = views(c, R.layout.gw_dash);
            v.setTextViewText(R.id.plan, plan);
            JSONArray ex = today.equals(data.optString("xdate")) ? data.optJSONArray("ex") : null;
            int[] rows = {R.id.ex0, R.id.ex1, R.id.ex2};
            for (int i = 0; i < rows.length; i++) {
                JSONObject row = ex == null ? null : ex.optJSONObject(i);
                v.setViewVisibility(rows[i], row == null ? View.GONE : View.VISIBLE);
                if (row != null) v.setTextViewText(rows[i], row.optString("n") + "  " + row.optString("s"));
            }
            boolean has = ex != null && ex.length() > 0;
            int more = data.optInt("more");
            v.setTextViewText(R.id.more, has && more > 0 ? "+ " + more + " more" : "");
            v.setTextViewText(R.id.mins, has ? "about " + data.optInt("mins") + " min" : "");
            v.setTextViewText(R.id.total, water + " of " + goal);
            week(v, data, today);
            open(c, v, R.id.start, "start");
            open(c, v, R.id.root, "home");
            water(c, v, type, R.id.add250, 250);
            return v;
        }
        RemoteViews v = views(c, R.layout.gw_actions);
        v.setTextViewText(R.id.start, "Start workout\n" + plan);
        v.setTextViewText(R.id.add250, "+250 ml\n" + water + " of " + goal);
        open(c, v, R.id.start, "start");
        open(c, v, R.id.stretch, "stretch");
        open(c, v, R.id.skip, "skip");
        water(c, v, type, R.id.add250, 250);
        return v;
    }

    private static RemoteViews views(Context c, int layout) {
        return new RemoteViews(c.getPackageName(), layout);
    }

    private static String day(Date d) {
        return new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(d);
    }

    private static void week(RemoteViews v, JSONObject data, String today) {
        JSONArray week = data.optJSONArray("week");
        Calendar cal = Calendar.getInstance();
        cal.add(Calendar.DAY_OF_MONTH, -((cal.get(Calendar.DAY_OF_WEEK) + 5) % 7));
        for (int i = 0; i < 7; i++) {
            String date = day(cal.getTime());
            String st = "";
            for (int k = 0; week != null && k < week.length(); k++) {
                JSONObject o = week.optJSONObject(k);
                if (o != null && date.equals(o.optString("d"))) st = o.optString("st");
            }
            String mark = st.equals("done") ? "\u2713" : st.equals("rest") ? "zz" : st.equals("miss") ? "\u00d7"
                    : st.equals("away") ? "-" : "\u2022";
            boolean now = date.equals(today);
            v.setTextViewText(DAYS[i], LETTERS[i] + "\n" + mark);
            v.setInt(DAYS[i], "setBackgroundResource", now ? R.drawable.gw_lime : R.drawable.gw_grey);
            v.setTextColor(DAYS[i], now ? 0xFF0E1205 : st.equals("done") ? 0xFFA9DB43 : 0xFFAAB5BD);
            cal.add(Calendar.DAY_OF_MONTH, 1);
        }
    }

    /** A tumbler that fills toward the daily goal, with the total underneath. */
    private static Bitmap glass(int water, int goal) {
        Bitmap bmp = Bitmap.createBitmap(200, 200, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bmp);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        Path cup = new Path();
        cup.moveTo(48, 12);
        cup.lineTo(152, 12);
        cup.lineTo(136, 152);
        cup.quadTo(134, 162, 122, 162);
        cup.lineTo(78, 162);
        cup.quadTo(66, 162, 64, 152);
        cup.close();
        p.setColor(0x331D2A3A);
        canvas.drawPath(cup, p);
        float level = Math.min(water, goal) / (float) Math.max(goal, 1);
        if (level > 0) {
            canvas.save();
            canvas.clipPath(cup);
            p.setColor(0xFF6E9BC7);
            canvas.drawRect(0, 162 - 144 * level, 200, 170, p);
            canvas.restore();
        }
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(8);
        p.setStrokeJoin(Paint.Join.ROUND);
        p.setColor(water >= goal ? 0xFFA9DB43 : 0xFFDCEBF8);
        canvas.drawPath(cup, p);
        p.setStyle(Paint.Style.FILL);
        p.setTextAlign(Paint.Align.CENTER);
        p.setTextSize(32);
        p.setFakeBoldText(true);
        canvas.drawText(water + " ml", 100, 196, p);
        return bmp;
    }

    private static Bitmap ring(int water, int goal) {
        int size = 260;
        Bitmap bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bmp);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setStyle(Paint.Style.STROKE);
        p.setStrokeWidth(26);
        p.setStrokeCap(Paint.Cap.ROUND);
        RectF box = new RectF(18, 18, size - 18, size - 18);
        p.setColor(0xFF1D2A3A);
        canvas.drawArc(box, 0, 360, false, p);
        p.setColor(0xFF6E9BC7);
        if (water > 0) canvas.drawArc(box, -90, 360f * Math.min(water, goal) / Math.max(goal, 1), false, p);
        p.setStyle(Paint.Style.FILL);
        p.setTextAlign(Paint.Align.CENTER);
        p.setColor(0xFFF2F4F5);
        p.setTextSize(62);
        p.setFakeBoldText(true);
        canvas.drawText(String.valueOf(water), size / 2f, size / 2f + 8, p);
        p.setColor(0xFFAAB5BD);
        p.setTextSize(32);
        p.setFakeBoldText(false);
        canvas.drawText("of " + goal, size / 2f, size / 2f + 52, p);
        return bmp;
    }

    private static void open(Context c, RemoteViews v, int id, String action) {
        Intent intent = new Intent(c, MainActivity.class);
        intent.setAction("com.abhishek.gymmy.OPEN_" + action);
        intent.putExtra(ACTION, action);
        intent.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        v.setOnClickPendingIntent(id, PendingIntent.getActivity(c, action.hashCode(), intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
    }

    private static void water(Context c, RemoteViews v, Class<?> type, int id, int ml) {
        Intent intent = new Intent(c, type);
        intent.setAction(WATER);
        intent.putExtra("ml", ml);
        v.setOnClickPendingIntent(id, PendingIntent.getBroadcast(c, ml, intent,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
    }
}
