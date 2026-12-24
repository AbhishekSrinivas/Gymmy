package com.abhishek.gymmy;

import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Receives today's plan and water from the web app and redraws the home screen widget. */
@CapacitorPlugin(name = "GymmyWidget")
public class GymmyWidgetPlugin extends Plugin {
    @PluginMethod
    public void update(PluginCall call) {
        String data = call.getString("data", "{}");
        getContext().getSharedPreferences(GymmyWidget.PREFS, 0).edit().putString("data", data).apply();
        GymmyWidget.refresh(getContext());
        call.resolve();
    }
}
