package com.treinoadois.wear;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.Service;
import android.content.Context;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.hardware.Sensor;
import android.hardware.SensorEvent;
import android.hardware.SensorEventListener;
import android.hardware.SensorManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;

/** Mede a frequência cardíaca durante o treino, mesmo com a tela apagada. Para sozinho após 25 min sem séries. */
public class HeartService extends Service implements SensorEventListener {
    private static final long IDLE = 25 * 60 * 1000L;
    static volatile boolean running = false;
    static volatile int last = 0;
    private static String key = "";
    private static double sum = 0;
    private static int n = 0, max = 0;
    private static volatile long touched = 0;
    private final Handler h = new Handler(Looper.getMainLooper());
    private final Runnable idle = new Runnable() {
        @Override public void run() { if (System.currentTimeMillis() - touched > IDLE) stopSelf(); else h.postDelayed(this, 60000); }
    };

    /** Um treino novo (dia, treino ou pessoa) zera a média. */
    static synchronized void begin(Context c, String session) {
        touched = System.currentTimeMillis();
        if (!session.equals(key)) { key = session; sum = 0; n = 0; max = 0; }
        if (running) return;
        try { c.startForegroundService(new Intent(c, HeartService.class)); } catch (Exception ignored) { }
    }
    static synchronized void add(int bpm) { last = bpm; if (key.isEmpty() || bpm < 35 || bpm > 230) return; sum += bpm; n++; if (bpm > max) max = bpm; }
    /** {média, máxima} ou null enquanto não houver leituras suficientes */
    static synchronized int[] stats(String session) { return n < 5 || !session.equals(key) ? null : new int[]{(int) Math.round(sum / n), max}; }

    @Override
    public int onStartCommand(Intent i, int flags, int id) {
        try {
            NotificationManager nm = getSystemService(NotificationManager.class);
            nm.createNotificationChannel(new NotificationChannel("treino", "Treino em andamento", NotificationManager.IMPORTANCE_LOW));
            Notification nt = new Notification.Builder(this, "treino").setSmallIcon(android.R.drawable.ic_media_play)
                    .setContentTitle("Spotter").setContentText("Medindo a frequência cardíaca").setOngoing(true).build();
            if (Build.VERSION.SDK_INT >= 34) startForeground(5, nt, ServiceInfo.FOREGROUND_SERVICE_TYPE_HEALTH); else startForeground(5, nt);
            SensorManager sm = (SensorManager) getSystemService(SENSOR_SERVICE);
            Sensor s = sm.getDefaultSensor(Sensor.TYPE_HEART_RATE);
            if (s != null && !running) sm.registerListener(this, s, SensorManager.SENSOR_DELAY_NORMAL);
            running = true;
            h.removeCallbacks(idle); h.postDelayed(idle, 60000);
        } catch (Exception e) { stopSelf(); }
        return START_NOT_STICKY;
    }
    @Override public void onSensorChanged(SensorEvent e) { if (e.values.length > 0 && e.values[0] > 0) add(Math.round(e.values[0])); }
    @Override public void onAccuracyChanged(Sensor s, int a) { }
    @Override public void onDestroy() { running = false; h.removeCallbacks(idle); try { ((SensorManager) getSystemService(SENSOR_SERVICE)).unregisterListener(this); } catch (Exception ignored) { } super.onDestroy(); }
    @Override public IBinder onBind(Intent i) { return null; }
}
