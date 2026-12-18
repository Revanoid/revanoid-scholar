package com.revanoid.scholar;

import android.app.*;
import android.content.*;
import android.net.Uri;
import android.os.*;
import android.util.Base64;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.*;

public final class Scholar extends Activity {
    static final String ROOT="https://app.revanoid.invalid/";
    private final Set<String> assets=new HashSet<>();
    WebView view;
    ValueCallback<Uri[]> picker;
    byte[] output;
    void info(String message){runOnUiThread(()->Toast.makeText(this,message,Toast.LENGTH_LONG).show());}
    public void onCreate(Bundle saved){
        super.onCreate(saved);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_SECURE);
        if(Build.VERSION.SDK_INT>=33)setRecentsScreenshotEnabled(false);
        try{assets.addAll(Arrays.asList(getAssets().list("")));}
        catch(IOException e){info("Could not read application resources");finish();return;}
        FrameLayout container=new FrameLayout(this);
        view=new WebView(this);container.addView(view);setContentView(container);
        if(Build.VERSION.SDK_INT>=30){
            getWindow().setDecorFitsSystemWindows(false);
            container.setOnApplyWindowInsetsListener((v,insets)->{
                android.graphics.Insets i=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());
                v.setPadding(i.left,i.top,i.right,i.bottom);return insets;
            });
            WindowInsetsController controller=getWindow().getInsetsController();
            if(controller!=null)controller.setSystemBarsAppearance(24,24);
        }
        WebSettings settings=view.getSettings();
        settings.setJavaScriptEnabled(true);settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setBlockNetworkLoads(true);
        view.setImportantForAutofill(View.IMPORTANT_FOR_AUTOFILL_NO_EXCLUDE_DESCENDANTS);
        view.setWebViewClient(new WebViewClient(){
            public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest request){return !request.getUrl().toString().equals(ROOT+"index.html");}
            public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest request){
                String url=request.getUrl().toString();
                if(url.startsWith(ROOT)){
                    String name=url.substring(ROOT.length());
                    if(assets.contains(name)&&name.matches("[a-zA-Z0-9_.-]+"))try{
                        String mime=name.endsWith(".png")?"image/png":name.endsWith(".wasm")?"application/wasm":
                            name.endsWith(".css")?"text/css":(name.endsWith(".js")||name.endsWith(".mjs"))?"application/javascript":"text/html";
                        Map<String,String> headers=new HashMap<>();
                        headers.put("Cache-Control","no-store");
                        return new WebResourceResponse(mime,mime.startsWith("text/")?"UTF-8":null,200,"OK",headers,getAssets().open(name));
                    }catch(IOException ignored){}
                }
                return new WebResourceResponse("text/plain","utf-8",403,"Forbidden",null,new ByteArrayInputStream(new byte[0]));
            }
        });
        view.setWebChromeClient(new WebChromeClient(){
            public boolean onShowFileChooser(WebView v,ValueCallback<Uri[]> callback,FileChooserParams params){
                if(picker!=null)picker.onReceiveValue(null);
                picker=callback;
                Intent i=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*");
                i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,params.getMode()==FileChooserParams.MODE_OPEN_MULTIPLE);
                try{startActivityForResult(i,11);}catch(Exception e){picker=null;callback.onReceiveValue(null);info("No document picker available");}
                return true;
            }
        });
        view.addJavascriptInterface(new Bridge(),"Scholar");
        view.loadUrl(ROOT+"index.html");
    }
    public final class Bridge {
        private String name;
        private boolean share;
        private ByteArrayOutputStream stream;
        @JavascriptInterface public void site(){
            runOnUiThread(()->{try{startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://revanoid.com/")));}catch(Exception e){info("No web browser available");}});
        }
        @JavascriptInterface public void begin(String title,boolean send){
            name=title.replace('/','_').replace('\\','_');share=send;
            stream=new ByteArrayOutputStream();
        }
        @JavascriptInterface public void chunk(String s){
            if(stream==null)return;
            byte[] bytes=Base64.decode(s,Base64.NO_WRAP);
            if(stream.size()+bytes.length>115*1024*1024){stream=null;info("Export too large");return;}
            stream.write(bytes,0,bytes.length);
        }
        @JavascriptInterface public void finish(){
            if(stream==null)return;
            final byte[] data=stream.toByteArray();stream=null;
            final String file=name;final boolean send=share;
            runOnUiThread(()->{
                try{
                    if(send){startActivity(Intent.createChooser(ShareProvider.offer(file,data),"Share a copy"));return;}
                    if(output!=null){info("Complete the previous export first");return;}
                    output=data;
                    Intent i=new Intent(Intent.ACTION_CREATE_DOCUMENT).setType(ShareProvider.mime(file)).addCategory(Intent.CATEGORY_OPENABLE);
                    startActivityForResult(i.putExtra(Intent.EXTRA_TITLE,file),12);
                }catch(Exception e){output=null;info("Unable to open the document picker");}
            });
        }
    }
    protected void onActivityResult(int request,int result,Intent intent){
        super.onActivityResult(request,result,intent);
        if(request==11&&picker!=null){
            List<Uri> uris=new ArrayList<>();
            if(result==RESULT_OK&&intent!=null){
                ClipData clip=intent.getClipData();
                if(clip!=null){for(int i=0;i<clip.getItemCount();i++)uris.add(clip.getItemAt(i).getUri());}
                else uris.add(intent.getData());
            }
            uris.removeIf(u->u==null||!"content".equals(u.getScheme())||"com.revanoid.scholar.share".equals(u.getAuthority()));
            picker.onReceiveValue(uris.isEmpty()?null:uris.toArray(new Uri[0]));picker=null;
        }else if(request==12){
            final byte[] data=output;output=null;
            if(result!=RESULT_OK||intent==null)return;
            if(data==null){info("Export interrupted. Please try again.");return;}
            final Uri uri=intent.getData();
            if(uri==null||!"content".equals(uri.getScheme()))return;
            new Thread(()->{try(OutputStream out=getContentResolver().openOutputStream(uri,"wt")){
                out.write(data);out.flush();info("Copy saved");
            }catch(Exception e){info("Could not save this copy");}}).start();
        }
    }
    @Override public void onBackPressed(){view.evaluateJavascript("window.scholarBack && window.scholarBack()",s->{if(!"true".equals(s))moveTaskToBack(true);});}
    @Override protected void onDestroy(){view.removeJavascriptInterface("Scholar");view.destroy();super.onDestroy();}
}
