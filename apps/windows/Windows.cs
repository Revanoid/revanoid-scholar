using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
[assembly:AssemblyTitle("Revanoid Scholar")]
[assembly:AssemblyCompany("Revanoid")]
[assembly:AssemblyProduct("Revanoid Scholar")]
[assembly:AssemblyCopyright("Revanoid and contributors")]
[assembly:AssemblyVersion("1.1.1.0")]
internal static class Bootstrap {
    [DllImport("kernel32.dll", CharSet=CharSet.Unicode)]
    static extern bool SetDllDirectory(string dir);
    internal static bool Test;
    internal static string Root,Runtime;
    [STAThread] static int Main(string[] args) {
        Test=Array.IndexOf(args,"--self-test")>=0;
        try {
            var assembly=Assembly.GetExecutingAssembly();
            Root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                 "Revanoid","Scholar",Test?"Smoke":"Main");
            Runtime=Path.Combine(Root,assembly.ManifestModule.ModuleVersionId.ToString());
            Directory.CreateDirectory(Path.Combine(Runtime,"web"));
            foreach(string name in assembly.GetManifestResourceNames()){
                var path=Path.Combine(Runtime,name.StartsWith("ui-")?Path.Combine("web",name.Substring(3)):name);
                using(var stream=assembly.GetManifestResourceStream(name)){
                    byte[] bytes=new BinaryReader(stream).ReadBytes((int)stream.Length);
                    if(!File.Exists(path)||!System.Linq.Enumerable.SequenceEqual(bytes,File.ReadAllBytes(path)))
                        File.WriteAllBytes(path,bytes);
                }
            }
            SetDllDirectory(Runtime);
            AppDomain.CurrentDomain.AssemblyResolve+=(sender,e)=>{
                string simple=new AssemblyName(e.Name).Name;
                if(simple!="Microsoft.Web.WebView2.Core"&&simple!="Microsoft.Web.WebView2.WinForms")return null;
                return Assembly.LoadFrom(Path.Combine(Runtime,simple+".dll"));
            };
            Application.EnableVisualStyles();
            Application.SetCompatibleTextRenderingDefault(false);
            Application.Run(new Workspace());
            return Environment.ExitCode;
        }catch(Exception error){Fail(error);return 1;}
    }
    public static void Fail(Exception e){
        Environment.ExitCode=1;
        if(Test)File.WriteAllText(Path.Combine(Root,"error.txt"),e.ToString());
        else MessageBox.Show("Cannot start Scholar. Check the Microsoft Edge WebView2 Runtime and writable local storage.\n"+e.Message,"Revanoid Scholar");
    }
}
sealed class Workspace : Form {
    [DllImport("user32.dll",SetLastError=true)] static extern bool SetWindowDisplayAffinity(IntPtr window,uint affinity);
    [DllImport("user32.dll",SetLastError=true)] static extern bool GetWindowDisplayAffinity(IntPtr window,out uint affinity);
    readonly WebView2 browser=new WebView2();
    bool guarded;
    protected override void OnHandleCreated(EventArgs e){
        base.OnHandleCreated(e);
        uint actual;
        guarded=(SetWindowDisplayAffinity(Handle,0x11)||SetWindowDisplayAffinity(Handle,1)) &&
            GetWindowDisplayAffinity(Handle,out actual)&&actual!=0;
        if(!guarded)Text="Revanoid Scholar  |  Capture protection unavailable";
    }
    readonly Timer timer=new Timer{Interval=25000};
    const string Home="https://app.revanoid.invalid/index.html";
    internal Workspace(){
        Text="Revanoid Scholar"; Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition=FormStartPosition.CenterScreen;ClientSize=new Size(1280,820);MinimumSize=new Size(385,520);
        browser.Dock=DockStyle.Fill;Controls.Add(browser);
        if(Bootstrap.Test){ShowInTaskbar=false;Opacity=0;timer.Tick+=(s,e)=>{Environment.ExitCode=2;Close();};timer.Start();}
        Load+=Open;
    }
    async void Open(object sender,EventArgs args){
        try{
            var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(Bootstrap.Root,"Data"));
            await browser.EnsureCoreWebView2Async(env);
            var core=browser.CoreWebView2;
            core.Settings.AreDevToolsEnabled=false;
            core.Settings.AreBrowserAcceleratorKeysEnabled=false;
            core.Settings.IsZoomControlEnabled=false;
            core.Settings.IsPinchZoomEnabled=false;
            core.Settings.IsSwipeNavigationEnabled=false;
            core.AddWebResourceRequestedFilter("https://app.revanoid.invalid/*",CoreWebView2WebResourceContext.All);
            core.WebResourceRequested+=(s,e)=>{
                var uri=new Uri(e.Request.Uri);
                string file=uri.AbsolutePath.TrimStart('/');
                string mime=file.EndsWith(".mjs")||file.EndsWith(".js")?"text/javascript":file.EndsWith(".wasm")?"application/wasm":file.EndsWith(".css")?"text/css":file.EndsWith(".png")?"image/png":"text/html";
                string asset=Path.Combine(Bootstrap.Runtime,"web",file);
                if(uri.Host=="app.revanoid.invalid" && System.Text.RegularExpressions.Regex.IsMatch(file,@"^[\w.\-]+$")&&File.Exists(asset)){
                    e.Response=env.CreateWebResourceResponse(new MemoryStream(File.ReadAllBytes(asset)),200,"OK","Content-Type: "+mime+"\r\nCache-Control: no-store");
                }else e.Response=env.CreateWebResourceResponse(null,404,"Not Found","");
            };
            core.Settings.AreDefaultContextMenusEnabled=false;
            core.Settings.IsPasswordAutosaveEnabled=false;
            core.Settings.IsGeneralAutofillEnabled=false;
            core.Settings.AreHostObjectsAllowed=false;
            core.SetVirtualHostNameToFolderMapping("app.revanoid.invalid",Path.Combine(Bootstrap.Runtime,"web"),CoreWebView2HostResourceAccessKind.Deny);
            core.NavigationStarting+=(s,e)=>{if(e.Uri!=Home)e.Cancel=true;};
            core.NewWindowRequested+=(s,e)=>e.Handled=true;
            core.PermissionRequested+=(s,e)=>e.State=CoreWebView2PermissionState.Deny;
            core.WebMessageReceived+=(s,e)=>{
                if(e.Source==Home&&e.WebMessageAsJson=="\"website\"")Process.Start(new ProcessStartInfo("https://revanoid.com/"){UseShellExecute=true});
            };
            core.DownloadStarting+=(s,e)=>{
                if(!e.DownloadOperation.Uri.StartsWith("blob:https://app.revanoid.invalid/")){e.Cancel=true;return;}
                using(var dialog=new SaveFileDialog{FileName=Path.GetFileName(e.ResultFilePath),OverwritePrompt=true}){
                    e.Handled=true;
                    if(dialog.ShowDialog(this)==DialogResult.OK)e.ResultFilePath=dialog.FileName;
                    else e.Cancel=true;
                }
            };
            if(Bootstrap.Test)core.NavigationCompleted+=async(s,e)=>{
                try{
                    for(int i=0;i<80;i++){
                        var ready=await core.ExecuteScriptAsync("!!(document.querySelector('[data-a=setup]') && crypto.subtle && db && scholarNames.length===26)");
                        if(ready=="true"){
                            await core.ExecuteScriptAsync("Promise.all([import('./docx.mjs'),import('./pptx.mjs'),import('./pdf.min.mjs'),fetch('docx_parser_bg.wasm').then(x=>WebAssembly.compileStreaming(x))]).then(()=>window.readyModules=true).catch(x=>window.readyModules=String(x))");
                            for(int n=0;n<80;n++){
                                var state=await core.ExecuteScriptAsync("window.readyModules||false");
                                if(state=="true"){Environment.ExitCode=guarded?0:5;Close();return;}
                                if(state!="false")throw new Exception(state);
                                await System.Threading.Tasks.Task.Delay(120);
                            }
                            throw new TimeoutException("Reader self-test timed out");
                        }
                        await System.Threading.Tasks.Task.Delay(150);
                    }
                    Bootstrap.Fail(new Exception(await core.ExecuteScriptAsync("document.body.innerText.slice(0,200)")));Close();
                }catch(Exception error){Bootstrap.Fail(error);Close();}
            };
            core.Navigate(Home);
        }catch(Exception error){Bootstrap.Fail(error);Close();}
    }
}
