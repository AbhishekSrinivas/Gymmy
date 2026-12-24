package com.abhishek.gymmy;

import android.content.Intent;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

/** Link between the web app and the home screen widgets. */
@CapacitorPlugin(name = "GymmyWidget")
public class GymmyWidgetPlugin extends Plugin {
    @PluginMethod
    public void update(PluginCall call) {
        WidgetStore.setData(getContext(), call.getString("data", "{}"));
        Widgets.refreshAll(getContext());
        call.resolve();
    }

    /** Hands over water logged on a widget and the button that opened the app, once. */
    @PluginMethod
    public void drain(PluginCall call) {
        JSObject out = new JSObject();
        out.put("pending", WidgetStore.takePending(getContext()));
        Intent intent = getActivity().getIntent();
        if (intent != null && intent.hasExtra(Widgets.ACTION)) {
            out.put("action", intent.getStringExtra(Widgets.ACTION));
            intent.removeExtra(Widgets.ACTION);
        }
        call.resolve(out);
    }

    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        getActivity().setIntent(intent);
    }
}
