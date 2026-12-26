package com.treinoadois.app;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ContentValues;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Matrix;
import android.graphics.drawable.ColorDrawable;
import android.media.ExifInterface;
import android.provider.MediaStore;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.util.Base64;
import androidx.core.content.FileProvider;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.util.Arrays;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import android.content.res.Configuration;
import android.graphics.Color;
import android.os.Build;
import android.view.View;
import android.app.AlarmManager;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import com.google.android.gms.wearable.MessageClient;
import com.google.android.gms.wearable.PutDataMapRequest;
import com.google.android.gms.wearable.Wearable;
import java.nio.charset.StandardCharsets;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.credentials.ClearCredentialStateRequest;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.ClearCredentialException;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.webkit.WebViewAssetLoader;

import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;

import org.json.JSONObject;

import java.util.concurrent.Executor;

public class MainActivity extends Activity {
    // ID do cliente da Web do projeto Firebase "treino-a-dois-7d8cd"
    private static final String WEB_CLIENT_ID =
            "697042315294-aok3v80lcuijkfecs2tb1v8c91vdlba1.apps.googleusercontent.com";
    private static final String START_URL =
            "https://appassets.androidplatform.net/assets/index.html";

    static volatile boolean foreground = false;
    static volatile boolean alive = false;
    private MessageClient.OnMessageReceivedListener watchListener;
    private WebView web;
    private CredentialManager credentials;
    private Executor mainExecutor;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        applySystemBars();
        credentials = CredentialManager.create(this);
        final Handler main = new Handler(Looper.getMainLooper());
        mainExecutor = main::post;

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web = new WebView(this);
        web.setBackgroundColor(isNight() ? Color.parseColor("#0E1C18") : Color.parseColor("#E9EDEB"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                return loader.shouldInterceptRequest(request.getUrl());
            }

            // Links de fora do app (vídeos do YouTube) abrem no app do YouTube ou no navegador
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri u = request.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) { }
                return true;
            }
        });
        RestReceiver.ensureChannel(this);
        alive = true;
        // Mensagens do relógio: séries marcadas e pedidos de atualização
        watchListener = ev -> {
            if ("/spotter/log".equals(ev.getPath())) { WatchListenerService.enqueue(this, new String(ev.getData(), StandardCharsets.UTF_8)); callJs("onWatchQueue", ""); }
            else if ("/spotter/refresh".equals(ev.getPath())) callJs("onWatchRefresh", "");
        };
        try { Wearable.getMessageClient(this).addListener(watchListener); } catch (Exception ignored) { }
        WatchListenerService.onQueue = () -> callJs("onWatchQueue", "");
        WatchListenerService.pull(this);
        web.addJavascriptInterface(new Bridge(), "AndroidApp");
        setContentView(web);

        if (state != null) web.restoreState(state);
        else web.loadUrl(START_URL);
    }

    private void callJs(String fn, String arg) {
        final String js = "window." + fn + " && window." + fn + "(" + JSONObject.quote(arg) + ")";
        runOnUiThread(() -> web.evaluateJavascript(js, null));
    }

    private void signIn() {
        GetSignInWithGoogleOption option = new GetSignInWithGoogleOption.Builder(WEB_CLIENT_ID).build();
        GetCredentialRequest request = new GetCredentialRequest.Builder()
                .addCredentialOption(option)
                .build();
        credentials.getCredentialAsync(this, request, new CancellationSignal(), mainExecutor,
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override
                    public void onResult(GetCredentialResponse result) {
                        Credential c = result.getCredential();
                        if (c instanceof CustomCredential
                                && GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())) {
                            try {
                                GoogleIdTokenCredential g = GoogleIdTokenCredential.createFrom(c.getData());
                                callJs("onNativeSignIn", g.getIdToken());
                            } catch (Exception e) {
                                callJs("onNativeSignInError", "token: " + e.getMessage());
                            }
                        } else {
                            callJs("onNativeSignInError", "Tipo de login inesperado");
                        }
                    }

                    @Override
                    public void onError(GetCredentialException e) {
                        if (e instanceof GetCredentialCancellationException) callJs("onNativeSignInError", "cancelado");
                        else callJs("onNativeSignInError", e.getClass().getSimpleName() + ": " + e.getMessage());
                    }
                });
    }

    private void signOut() {
        credentials.clearCredentialStateAsync(new ClearCredentialStateRequest(), new CancellationSignal(), mainExecutor,
                new CredentialManagerCallback<Void, ClearCredentialException>() {
                    @Override public void onResult(Void v) { }
                    @Override public void onError(ClearCredentialException e) { }
                });
    }

    private class Bridge {
        @JavascriptInterface
        public void signIn() { runOnUiThread(MainActivity.this::signIn); }

        @JavascriptInterface
        public void signOut() { runOnUiThread(MainActivity.this::signOut); }

        @JavascriptInterface
        public void scheduleRest(String who, int seconds) { runOnUiThread(() -> MainActivity.this.scheduleRest(who, seconds)); }

        @JavascriptInterface
        public void cancelRest(String who) { runOnUiThread(() -> MainActivity.this.cancelRest(who)); }

        @JavascriptInterface
        public void pushWatch(String json) { runOnUiThread(() -> MainActivity.this.pushWatch(json)); }

        @JavascriptInterface
        public String takeWatchQueue() {
            return WatchListenerService.take(MainActivity.this);
        }

        @JavascriptInterface
        public String version() { return "5.6"; }

        /** light = série, double = recorde, strong = fim do descanso */
        @JavascriptInterface
        public void haptic(String kind) {
            try {
                Vibrator v = (Vibrator) getSystemService(VIBRATOR_SERVICE);
                long[] p = "strong".equals(kind) ? new long[]{0, 450, 150, 450} : "double".equals(kind) ? new long[]{0, 60, 90, 90} : new long[]{0, 30};
                if (Build.VERSION.SDK_INT >= 26) v.vibrate(VibrationEffect.createWaveform(p, -1)); else v.vibrate(p, -1);
            } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public void setBars(boolean dark) { runOnUiThread(() -> { barsDark = dark; applySystemBars(); }); }

        /** Abre a janela do Android para escolher onde salvar o arquivo */
        @JavascriptInterface
        public void saveFile(String name, String mime, String text) {
            pendingSave = text;
            runOnUiThread(() -> {
                try { startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, name), REQ_SAVE); }
                catch (Exception e) { callJs("onFileSaved", "erro"); }
            });
        }

        @JavascriptInterface
        public void openFile() {
            runOnUiThread(() -> {
                try { startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*"), REQ_OPEN); }
                catch (Exception e) { callJs("onFileOpened", ""); }
            });
        }

        /** Cópia extra dentro do app, feita antes da migração. Guarda as 5 últimas. */
        @JavascriptInterface
        public void stash(String name, String text) {
            try {
                File dir = new File(getFilesDir(), "backups"); dir.mkdirs();
                write(new FileOutputStream(new File(dir, name.replaceAll("[^A-Za-z0-9._-]", "_"))), text);
                File[] all = dir.listFiles();
                if (all != null && all.length > 5) {
                    Arrays.sort(all, (x, y) -> Long.compare(x.lastModified(), y.lastModified()));
                    for (int i = 0; i < all.length - 5; i++) all[i].delete();
                }
            } catch (Exception ignored) { }
        }

        @JavascriptInterface
        public void shareText(String text) {
            runOnUiThread(() -> { try { startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), null)); } catch (Exception ignored) { } });
        }

        /** target: "instagram" abre só o Instagram; qualquer outro valor abre a lista de apps */
        @JavascriptInterface
        public void shareTo(String base64, String target) {
            try {
                File dir = new File(getCacheDir(), "share"); dir.mkdirs();
                File[] old = dir.listFiles();
                if (old != null) for (File x : old) if (System.currentTimeMillis() - x.lastModified() > 3600000L) x.delete();
                File f = new File(dir, "spotter-" + System.currentTimeMillis() + ".jpg");
                try (FileOutputStream o = new FileOutputStream(f)) { o.write(Base64.decode(base64, Base64.DEFAULT)); }
                Uri u = FileProvider.getUriForFile(MainActivity.this, "com.treinoadois.app.files", f);
                Intent i = new Intent(Intent.ACTION_SEND).setType("image/jpeg").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
                i.setClipData(ClipData.newRawUri("", u));
                boolean ig = "instagram".equals(target);
                if (ig) i.setPackage("com.instagram.android");
                runOnUiThread(() -> {
                    try { startActivity(ig ? i : Intent.createChooser(i, null)); callJs("onShared", "ok"); }
                    catch (ActivityNotFoundException e) { callJs("onShared", "sem-app"); }
                    catch (Exception e) { callJs("onShared", "erro"); }
                });
            } catch (Exception e) { callJs("onShared", "erro"); }
        }

        @JavascriptInterface
        public void saveImage(String base64) {
            byte[] jpg = Base64.decode(base64, Base64.DEFAULT);
            String name = "spotter-" + System.currentTimeMillis() + ".jpg";
            if (Build.VERSION.SDK_INT < 29) { // Android 9 ou anterior: a pessoa escolhe a pasta, sem pedir permissão
                pendingImage = jpg;
                runOnUiThread(() -> {
                    try { startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/jpeg").putExtra(Intent.EXTRA_TITLE, name), REQ_IMAGE); }
                    catch (Exception e) { callJs("onImageSaved", "erro"); }
                });
                return;
            }
            try {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, "image/jpeg");
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, "Pictures/Spotter");
                Uri u = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, v);
                try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(jpg); }
                callJs("onImageSaved", "ok");
            } catch (Exception e) { callJs("onImageSaved", "erro"); }
        }

        @JavascriptInterface
        public void pickImage() {
            runOnUiThread(() -> {
                try { startActivityForResult(new Intent(Intent.ACTION_GET_CONTENT).addCategory(Intent.CATEGORY_OPENABLE).setType("image/*"), REQ_PICK); }
                catch (Exception e) { callJs("onImagePicked", ""); }
            });
        }
    }

    /** Lê a foto já reduzida e na posição certa, para não estourar a memória. */
    private String readPhoto(Uri u) throws IOException {
        BitmapFactory.Options o = new BitmapFactory.Options();
        o.inJustDecodeBounds = true;
        try (InputStream in = getContentResolver().openInputStream(u)) { BitmapFactory.decodeStream(in, null, o); }
        int s = 1;
        while (Math.max(o.outWidth, o.outHeight) / (s * 2) >= 1920) s *= 2;
        o = new BitmapFactory.Options();
        o.inSampleSize = s;
        Bitmap b;
        try (InputStream in = getContentResolver().openInputStream(u)) { b = BitmapFactory.decodeStream(in, null, o); }
        if (b == null) return "";
        int r = 0;
        try (InputStream in = getContentResolver().openInputStream(u)) {
            int e = new ExifInterface(in).getAttributeInt(ExifInterface.TAG_ORIENTATION, 1);
            r = e == 6 ? 90 : e == 3 ? 180 : e == 8 ? 270 : 0;
        } catch (Exception ignored) { }
        float k = Math.min(1f, 2400f / Math.max(b.getWidth(), b.getHeight()));
        Matrix m = new Matrix();
        m.postScale(k, k);
        m.postRotate(r);
        b = Bitmap.createBitmap(b, 0, 0, b.getWidth(), b.getHeight(), m, true);
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        b.compress(Bitmap.CompressFormat.JPEG, 90, out);
        return Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP);
    }

    private volatile byte[] pendingImage;
    private static final int REQ_SAVE = 21, REQ_OPEN = 22, REQ_PICK = 23, REQ_IMAGE = 24;
    private volatile String pendingSave;
    private Boolean barsDark = null;

    private static void write(OutputStream out, String text) throws IOException {
        try (OutputStream o = out) { o.write(text.getBytes(StandardCharsets.UTF_8)); }
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        Uri u = res == RESULT_OK && data != null ? data.getData() : null;
        if (req == REQ_SAVE) {
            String text = pendingSave; pendingSave = null;
            if (u == null || text == null) { callJs("onFileSaved", "cancelado"); return; }
            new Thread(() -> {
                String r = "ok";
                try { write(getContentResolver().openOutputStream(u, "wt"), text); } catch (Exception e) { r = "erro"; }
                callJs("onFileSaved", r);
            }).start();
        } else if (req == REQ_IMAGE) {
            byte[] jpg = pendingImage; pendingImage = null;
            if (u == null || jpg == null) { callJs("onImageSaved", "cancelado"); return; }
            new Thread(() -> {
                String r = "ok";
                try (OutputStream o = getContentResolver().openOutputStream(u)) { o.write(jpg); } catch (Exception e) { r = "erro"; }
                callJs("onImageSaved", r);
            }).start();
        } else if (req == REQ_PICK) {
            if (u == null) { callJs("onImagePicked", ""); return; }
            new Thread(() -> {
                String t = "";
                try { t = readPhoto(u); } catch (Exception | OutOfMemoryError ignored) { }
                callJs("onImagePicked", t);
            }).start();
        } else if (req == REQ_OPEN) {
            if (u == null) { callJs("onFileOpened", ""); return; }
            new Thread(() -> {
                String t = "";
                try (InputStream in = getContentResolver().openInputStream(u)) {
                    ByteArrayOutputStream b = new ByteArrayOutputStream(); byte[] buf = new byte[16384]; int n;
                    while ((n = in.read(buf)) > 0) b.write(buf, 0, n);
                    t = new String(b.toByteArray(), StandardCharsets.UTF_8);
                } catch (Exception ignored) { }
                callJs("onFileOpened", t);
            }).start();
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle out) {
        super.onSaveInstanceState(out);
        web.saveState(out);
    }

    private PendingIntent restIntent(String who) {
        Intent i = new Intent(this, RestReceiver.class).putExtra("who", who);
        return PendingIntent.getBroadcast(this, "ela".equals(who) ? 1 : 2, i,
                PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }

    private boolean askedNotif = false;

    private void scheduleRest(String who, int seconds) {
        if (Build.VERSION.SDK_INT >= 33 && !askedNotif
                && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED) {
            askedNotif = true;
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 7);
        }
        AlarmManager am = (AlarmManager) getSystemService(ALARM_SERVICE);
        long at = System.currentTimeMillis() + seconds * 1000L;
        PendingIntent pi = restIntent(who);
        am.cancel(pi);
        if (Build.VERSION.SDK_INT >= 31 && !am.canScheduleExactAlarms()) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
        else am.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, pi);
    }

    private void cancelRest(String who) {
        AlarmManager am = (AlarmManager) getSystemService(ALARM_SERVICE);
        am.cancel(restIntent(who));
    }

    @Override
    protected void onResume() {
        super.onResume();
        foreground = true;
        NotificationManager nm = (NotificationManager) getSystemService(NOTIFICATION_SERVICE);
        nm.cancel(1); nm.cancel(2);
        if (web != null) { WatchListenerService.pull(this); callJs("onAppResume", ""); }
    }

    @Override
    protected void onPause() {
        foreground = false;
        super.onPause();
    }

    // Envia o treino do dia para o relógio
    private void pushWatch(String json) {
        try {
            PutDataMapRequest r = PutDataMapRequest.create("/spotter/today");
            r.getDataMap().putString("json", json);
            r.getDataMap().putLong("t", System.currentTimeMillis());
            Wearable.getDataClient(this).putDataItem(r.asPutDataRequest().setUrgent())
                    .addOnFailureListener(e -> { });
        } catch (Exception ignored) { }
    }

    @Override
    protected void onDestroy() {
        alive = false;
        WatchListenerService.onQueue = null;
        try { if (watchListener != null) Wearable.getMessageClient(this).removeListener(watchListener); } catch (Exception ignored) { }
        super.onDestroy();
    }

    private boolean isNight() {
        return (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK)
                == Configuration.UI_MODE_NIGHT_YES;
    }

    // Barra de status e de navegação nas cores do app (claro/escuro)
    private void applySystemBars() {
        boolean night = barsDark != null ? barsDark : isNight();
        int bar = night ? Color.parseColor("#0E1C18") : Color.parseColor("#E9EDEB");
        int nav = bar;
        if (web != null) web.setBackgroundColor(bar);
        if (web != null) getWindow().setBackgroundDrawable(new ColorDrawable(bar));
        getWindow().setStatusBarColor(bar);
        getWindow().setNavigationBarColor(nav);
        View decor = getWindow().getDecorView();
        int flags = decor.getSystemUiVisibility();
        if (night) {
            flags &= ~View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (Build.VERSION.SDK_INT >= 26) flags &= ~View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        } else {
            flags |= View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR;
            if (Build.VERSION.SDK_INT >= 26) flags |= View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
        }
        decor.setSystemUiVisibility(flags);
    }

    @Override
    public void onConfigurationChanged(Configuration c) {
        super.onConfigurationChanged(c);
        applySystemBars();
    }

    // Voltar: o app decide (fecha o resumo, volta para Hoje); só sai se estiver no início
    @Override
    public void onBackPressed() {
        web.evaluateJavascript("window.onBack ? String(window.onBack()) : 'false'", value -> {
            if (!"\"true\"".equals(value)) MainActivity.super.onBackPressed();
        });
    }
}
