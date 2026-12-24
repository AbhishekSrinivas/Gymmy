package com.abhishek.gymmy;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import java.text.SimpleDateFormat;
import java.util.Date;
import java.util.Locale;
import org.json.JSONObject;

/** Home screen widget: today's workout and water. Tap to open the app. */
public class GymmyWidget extends AppWidgetProvider {
    static final String PREFS = "gymmy_widget";

    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) manager.updateAppWidget(id, build(context));
    }

    static void refresh(Context context) {
        AppWidgetManager manager = AppWidgetManager.getInstance(context);
        int[] ids = manager.getAppWidgetIds(new ComponentName(context, GymmyWidget.class));
        for (int id : ids) manager.updateAppWidget(id, build(context));
    }

    private static RemoteViews build(Context context) {
        RemoteViews views = new RemoteViews(context.getPackageName(), R.layout.gymmy_widget);
        String today = new SimpleDateFormat("yyyy-MM-dd", Locale.US).format(new Date());
        String plan = "Open Gymmy to see today";
        String water = "";
        try {
            JSONObject data = new JSONObject(context.getSharedPreferences(PREFS, 0).getString("data", "{}"));
            JSONObject days = data.optJSONObject("days");
            if (days != null && days.has(today)) plan = days.getString(today);
            int goal = data.optInt("goal", 0);
            int had = today.equals(data.optString("wdate")) ? data.optInt("water", 0) : 0;
            if (goal > 0) water = "Water " + had + " of " + goal + " ml";
        } catch (Exception ignored) {
        }
        views.setTextViewText(R.id.gw_plan, plan);
        views.setTextViewText(R.id.gw_water, water);
        Intent open = new Intent(context, MainActivity.class);
        views.setOnClickPendingIntent(R.id.gw_root, PendingIntent.getActivity(context, 0, open,
                PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        return views;
    }
}
