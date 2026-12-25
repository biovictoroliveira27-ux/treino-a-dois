package com.treinoadois.app;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;

import com.google.android.gms.wearable.DataClient;
import com.google.android.gms.wearable.DataEvent;
import com.google.android.gms.wearable.DataEventBuffer;
import com.google.android.gms.wearable.DataItem;
import com.google.android.gms.wearable.DataMapItem;
import com.google.android.gms.wearable.MessageEvent;
import com.google.android.gms.wearable.Wearable;
import com.google.android.gms.wearable.WearableListenerService;

import org.json.JSONArray;
import org.json.JSONObject;

import java.nio.charset.StandardCharsets;

/**
 * Recebe o que o relógio registrou e guarda numa fila até o app aplicar.
 * Relógio 3.0: itens em /spotter/wlog/*, que o Android entrega sozinho quando os aparelhos se reconectam.
 * Relógio 2.0: mensagens em /spotter/log.
 */
public class WatchListenerService extends WearableListenerService {
    static final String PREFS = "spotter_watch", LOGS = "/spotter/wlog";
    static volatile Runnable onQueue;
    private static final Object LOCK = new Object();

    static void enqueue(Context c, String json) {
        synchronized (LOCK) {
            try {
                SharedPreferences p = c.getSharedPreferences(PREFS, MODE_PRIVATE);
                JSONArray q = new JSONArray(p.getString("queue", "[]"));
                q.put(new JSONObject(json));
                p.edit().putString("queue", q.toString()).commit();
            } catch (Exception ignored) { }
        }
    }

    static String take(Context c) {
        synchronized (LOCK) {
            SharedPreferences p = c.getSharedPreferences(PREFS, MODE_PRIVATE);
            String q = p.getString("queue", "[]");
            p.edit().remove("queue").commit();
            return q;
        }
    }

    private static void consume(Context c, DataItem it) {
        String json = DataMapItem.fromDataItem(it).getDataMap().getString("json");
        Uri uri = it.getUri();
        if (json != null) enqueue(c, json);
        // Só apaga depois de guardar; se repetir, o app ignora pelo horário da série
        Wearable.getDataClient(c).deleteDataItems(uri);
    }

    /** Busca itens que chegaram com o app fechado. */
    static void pull(Context ctx) {
        final Context c = ctx.getApplicationContext();
        try {
            Wearable.getDataClient(c).getDataItems(Uri.parse("wear://*" + LOGS), DataClient.FILTER_PREFIX).addOnSuccessListener(buf -> {
                int n = 0;
                for (DataItem it : buf) { consume(c, it.freeze()); n++; }
                buf.release();
                Runnable r = onQueue;
                if (n > 0 && r != null) r.run();
            });
        } catch (Exception ignored) { }
    }

    @Override
    public void onDataChanged(DataEventBuffer events) {
        int n = 0;
        for (DataEvent e : events) {
            if (e.getType() != DataEvent.TYPE_CHANGED || !String.valueOf(e.getDataItem().getUri().getPath()).startsWith(LOGS)) continue;
            consume(this, e.getDataItem().freeze()); n++;
        }
        Runnable r = onQueue;
        if (n > 0 && r != null) r.run();
    }

    @Override
    public void onMessageReceived(MessageEvent e) {
        if (!"/spotter/log".equals(e.getPath()) || MainActivity.alive) return;
        enqueue(this, new String(e.getData(), StandardCharsets.UTF_8));
    }
}
