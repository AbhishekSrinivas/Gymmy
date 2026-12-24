package com.abhishek.gymmy;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.Context;
import android.content.Intent;

public abstract class BaseWidget extends AppWidgetProvider {
    @Override
    public void onUpdate(Context context, AppWidgetManager manager, int[] ids) {
        for (int id : ids) manager.updateAppWidget(id, Widgets.build(context, getClass()));
    }

    @Override
    public void onReceive(Context context, Intent intent) {
        if (Widgets.WATER.equals(intent.getAction())) {
            WidgetStore.addWater(context, intent.getIntExtra("ml", 250));
            Widgets.refreshAll(context);
            return;
        }
        super.onReceive(context, intent);
    }
}
