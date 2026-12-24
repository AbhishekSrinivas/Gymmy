package com.abhishek.gymmy;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;

public abstract class BaseWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) manager.updateAppWidget(id, Widgets.build(context, getClass()));
        Widgets.scheduleMidnight(context);
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        if (Widgets.WATER.equals(intent.getAction())) {
            int ml = intent.getIntExtra("ml", 250);
            if (ml < 0) ml = -Math.min(-ml, Widgets.waterNow(context));
            if (ml != 0) WidgetStore.addWater(context, ml);
            Widgets.refreshAll(context);
            return;
        }
        if (Widgets.MIDNIGHT.equals(intent.getAction())) {
            Widgets.refreshAll(context);
            return;
        }
        super.onReceive(context, intent);
    }
}
