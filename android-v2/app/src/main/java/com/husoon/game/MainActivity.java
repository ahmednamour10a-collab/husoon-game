package com.husoon.game;
import android.app.Activity;
import android.os.Bundle;
import android.util.Log;
import android.view.WindowManager;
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
                    v.evaluateJavascript("(function(){try{return 'top='+document.getElementById('top').children.length+' castle='+!!ART.building('castle')+' gate='+!!ART.building('gate')+' paving='+!!ART.ground('paving')}catch(e){return 'error '+e}})()",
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
        setContentView(web);
        web.loadUrl("https://" + HOST + "/index.html");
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
