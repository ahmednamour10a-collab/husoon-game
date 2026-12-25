package com.husoon.game;
import android.app.Activity;
import android.content.Intent;
import com.google.android.gms.auth.api.signin.GoogleSignIn;
import com.google.android.gms.auth.api.signin.GoogleSignInClient;
import com.google.android.gms.auth.api.signin.GoogleSignInOptions;
import com.google.android.gms.common.api.ApiException;
import org.json.JSONObject;
import android.content.pm.PackageManager;
import android.os.Build;
import android.webkit.JavascriptInterface;
import android.os.Bundle;
import android.util.Log;
import android.view.WindowManager;
import android.view.WindowInsets;
import android.widget.FrameLayout;
import android.graphics.Insets;
import android.webkit.ConsoleMessage;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.HashMap;

/* غلاف ويب: اللعبة (v2) كلها داخل الحزمة وتعمل بلا إنترنت.
   تُقدَّم من عنوان https داخلي لا من file:// لأن اللعبة تقيس الصور على canvas، ومتصفح أندرويد يمنع ذلك مع file://. */
public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private WebView web;

    @Override protected void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        web = new WebView(this);
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(false);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setTextZoom(100);
        web.setBackgroundColor(0xFF0E0806);
        /* الصفحة الوحيدة المحمّلة هي ملفات اللعبة من داخل الحزمة، فالجسر لا يراه محتوى خارجي */
        web.addJavascriptInterface(new Bridge(), "HusoonNative");
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                if (!HOST.equals(r.getUrl().getHost())) return null;
                String p = r.getUrl().getPath();
                p = (p == null || p.length() < 2) ? "index.html" : p.substring(1);
                try {
                    return new WebResourceResponse(mime(p), null, getAssets().open(p));
                } catch (IOException e) {
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", new HashMap<String, String>(), new ByteArrayInputStream(new byte[0]));
                }
            }
            @Override public void onPageFinished(final WebView v, String url) {
                /* سطر فحص في السجل يقرؤه اختبار المحاكي */
                v.postDelayed(new Runnable() { public void run() {
                    v.evaluateJavascript("(function(){try{return 'top='+document.getElementById('top').children.length+' castle='+!!ART.building('castle')+' gate='+!!ART.building('gate')+' paving='+!!ART.ground('paving')+' notify='+!!(window.NOTIFY&&NOTIFY.available)}catch(e){return 'error '+e}})()",
                        new android.webkit.ValueCallback<String>() { public void onReceiveValue(String x) { Log.i("HUSOON", "BOOT " + x); } });
                } }, 10000);
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onConsoleMessage(ConsoleMessage m) {
                Log.i("HUSOON", "CONSOLE " + m.messageLevel() + " " + m.message() + " @" + m.sourceId() + ":" + m.lineNumber());
                return true;
            }
        });
        /* من أندرويد ١٥ يُرسم التطبيق تحت أشرطة النظام: نُبعد اللعبة عنها وعن قصة الشاشة ولوحة المفاتيح */
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(0xFF0E0806);
        root.addView(web);
        if (Build.VERSION.SDK_INT >= 35) root.setOnApplyWindowInsetsListener((view, insets) -> {
            Insets i = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
            view.setPadding(i.left, i.top, i.right, i.bottom);
            return WindowInsets.CONSUMED;
        });
        setContentView(root);
        web.loadUrl("https://" + HOST + "/index.html");
    }

    private static final int SIGN_IN = 9;
    private GoogleSignInClient google(String clientId) {
        return GoogleSignIn.getClient(this, new GoogleSignInOptions.Builder(GoogleSignInOptions.DEFAULT_SIGN_IN).requestIdToken(clientId).requestEmail().build());
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != SIGN_IN) return;
        try {
            String token = GoogleSignIn.getSignedInAccountFromIntent(data).getResult(ApiException.class).getIdToken();
            web.evaluateJavascript("CLOUD.nativeToken(" + JSONObject.quote(token) + ")", null);
        } catch (ApiException e) {
            Log.i("HUSOON", "SIGNIN " + e.getStatusCode());
            if (e.getStatusCode() != 12501) web.evaluateJavascript("CLOUD.nativeFailed()", null);   // 12501 = المستخدم ألغى
        }
    }

    private class Bridge {
        @JavascriptInterface public void googleSignIn(final String clientId) {
            runOnUiThread(new Runnable() { public void run() { startActivityForResult(google(clientId).getSignInIntent(), SIGN_IN); } });
        }
        @JavascriptInterface public void googleSignOut(final String clientId) {
            runOnUiThread(new Runnable() { public void run() { google(clientId).signOut(); } });
        }
        @JavascriptInterface public void schedule(String json) { Notes.schedule(MainActivity.this, json); }
        @JavascriptInterface public void cancel() { Notes.cancel(MainActivity.this); }
        @JavascriptInterface public void askPermission() {
            if (Build.VERSION.SDK_INT >= 33) runOnUiThread(new Runnable() { public void run() {
                if (checkSelfPermission("android.permission.POST_NOTIFICATIONS") != PackageManager.PERMISSION_GRANTED)
                    requestPermissions(new String[] { "android.permission.POST_NOTIFICATIONS" }, 1);
            } });
        }
    }

    private static String mime(String p) {
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".woff2")) return "font/woff2";
        return "application/octet-stream";
    }

    @Override public void onBackPressed() {
        if (web != null && web.canGoBack()) web.goBack(); else super.onBackPressed();
    }
}
