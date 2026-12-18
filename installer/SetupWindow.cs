using System;
using System.Diagnostics;
using PathIcon=System.Windows.Shapes.Path;
using System.IO;
using System.Reflection;
using System.Threading.Tasks;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Documents;
using System.Windows.Input;
using System.Windows.Markup;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Automation;

internal sealed class SetupWindow {
    readonly InstallFiles files;
    internal readonly Window View;
    readonly Button primary;
    readonly TextBlock action, details;
    readonly bool update;
    bool busy, removing, finished;
    static Stream Resource(string key){return Assembly.GetExecutingAssembly().GetManifestResourceStream(key);}
    static string Read(string key){using(var reader=new StreamReader(Resource(key)))return reader.ReadToEnd();}
    T Get<T>(string name) where T:class{return (T)View.FindName(name);}
    TextBlock Text(string name){return Get<TextBlock>(name);}
    static SolidColorBrush Brush(string color){return (SolidColorBrush)new BrushConverter().ConvertFromString(color);}
    internal SetupWindow(InstallFiles paths,bool uninstall,bool? isUpdate=null){
        files=paths;
        removing=uninstall;
        update=isUpdate??File.Exists(files.App);
        using(var stream=Resource("SetupView"))View=(Window)XamlReader.Load(stream);
        using(var stream=Resource("Logo")){
            var image=BitmapFrame.Create(stream,BitmapCreateOptions.None,BitmapCacheOption.OnLoad);
            Get<Image>("Mark").Source=new CroppedBitmap(image,new Int32Rect(21,3,127,122));
        }
        CoverArt.Draw(Get<Canvas>("Artwork"));
        // Use the native app icon in the task switcher as well as the file picker.
        using(var stream=Resource("Icon"))View.Icon=BitmapFrame.Create(stream,BitmapCreateOptions.None,BitmapCacheOption.OnLoad);
        var area=SystemParameters.WorkArea;
        double scale=Math.Min(1,Math.Min((area.Width-12)/852,(area.Height-14)/536));
        View.Width=852*scale;View.Height=536*scale;
        Text("Version").Text="v"+Assembly.GetExecutingAssembly().GetName().Version.ToString(3);
        primary=Get<Button>("Primary");action=Text("ActionLabel");details=Text("Details");
        Get<Button>("Min").Click+=(s,e)=>View.WindowState=WindowState.Minimized;
        Get<Button>("Exit").Click+=(s,e)=>View.Close();
        View.Closing+=(s,e)=>{if(busy)e.Cancel=true;};
        View.MouseLeftButtonDown+=(s,e)=>{
            if(e.ButtonState==MouseButtonState.Pressed&&(e.GetPosition(View).Y<40||e.GetPosition(View).X<320))View.DragMove();
        };
        View.PreviewKeyDown+=(s,e)=>{
            if(e.Key!=Key.Escape||busy)return;
            if(Get<Border>("Reader").Visibility==Visibility.Visible)CloseDocument();else View.Close();
            e.Handled=true;
        };
        Get<Hyperlink>("Privacy").Click+=(s,e)=>Document("Privacy");
        Get<Hyperlink>("Terms").Click+=(s,e)=>Document("Terms");
        Get<Button>("Back").Click+=(s,e)=>CloseDocument();
        if(removing){
            View.Title="Uninstall Revanoid Scholar";
            Text("Heading").Text="Uninstall Scholar";
            Text("SectionTitle").Text="What stays on your PC";
            Text("Summary").Text="Remove the app and shortcuts for this account.";
            Text("Net").Text="Research workspace";Text("Web").Text="Microsoft components";
            Text("NetStatus").Text=Text("WebStatus").Text="Kept";
            details.Text="Your projects and exported files will stay on this PC. You can reinstall Scholar later to open your workspace.";
            Get<TextBlock>("Agreement").Visibility=Visibility.Collapsed;
            action.Text="Uninstall Scholar";
            primary.IsDefault=false;
            primary.Background=Brush("#A43241");
            Get<PathIcon>("Arrow").Visibility=Visibility.Collapsed;
            Get<Button>("Exit").IsDefault=true;
        }else{
            if(update){
                Text("Heading").Text="Update Scholar";
                Text("Summary").Text="Your projects and settings will stay on this PC.";
                Get<Run>("Consent").Text="By updating, you agree to the ";
                action.Text="Update and launch";
            }
            Check(Prerequisites.HasNet(),Prerequisites.HasWeb());
        }
        AutomationProperties.SetName(primary,action.Text);
        primary.Click+=RunAction;
    }
    internal void Check(bool net,bool web){
        Badge("Net",net);Badge("Web",web);
        details.Text=(net&&web)?"Setup adds desktop and Start menu shortcuts for your account.":
            "Setup adds desktop and Start menu shortcuts and downloads missing components from Microsoft. Windows may request administrator approval or a restart.";
    }
    void Badge(string name,bool ready){
        var t=Text(name+"Status");
        t.Text=ready?"✓  Ready":"Install needed";
        t.Foreground=Brush(ready?"#08694D":"#89520B");
        Get<Border>(name+"Badge").Background=Brush(ready?"#E2F5EE":"#FFF0D7");
    }
    internal void Document(string name){
        Text("DocTitle").Text=name=="Terms"?"Terms of use":"Privacy policy";
        var reader=Get<RichTextBox>("Doc");
        var flow=new FlowDocument{PagePadding=new Thickness(0,0,13,0),FontFamily=View.FontFamily,FontSize=14};
        foreach(var row in Read(name).Split('\n')){
            var value=row.Trim();
            if(value.Length==0||value.StartsWith("# "))continue;
            bool heading=value.StartsWith("## ");
            var part=new Paragraph(new Run(heading?value.Substring(3):value)){
                LineHeight=21,Margin=new Thickness(0,heading?12:0,0,7)};
            if(heading){part.FontSize=16;part.FontWeight=FontWeights.SemiBold;}
            flow.Blocks.Add(part);
        }
        reader.Document=flow;
        Get<Border>("Reader").Visibility=Visibility.Visible;
        Get<Grid>("Main").Visibility=Visibility.Hidden;
        primary.IsDefault=false;
        Get<Button>("Back").IsDefault=true;
        Get<Button>("Back").Focus();
        reader.ScrollToHome();
    }
    internal void CloseDocument(){
        Get<Border>("Reader").Visibility=Visibility.Collapsed;
        Get<Grid>("Main").Visibility=Visibility.Visible;
        Get<Button>("Back").IsDefault=false;
        primary.IsDefault=true;
        primary.Focus();
    }
    internal void Report(int value,string label){
        if(!View.Dispatcher.CheckAccess()){View.Dispatcher.Invoke(new Action(()=>Report(value,label)));return;}
        Get<TextBlock>("Agreement").Visibility=Visibility.Collapsed;
        Get<StackPanel>("Live").Visibility=Visibility.Visible;
        Text("Percent").Text=value+"%";
        Text("Status").Text=label;
        Get<ProgressBar>("Progress").Value=value;
        if(!removing&&value>=43)Check(Prerequisites.HasNet(),Prerequisites.HasWeb());
    }
    async void RunAction(object sender,RoutedEventArgs e){
        if(busy)return;
        if(finished){View.Close();return;}
        busy=true;primary.IsEnabled=false;Get<Button>("Exit").IsEnabled=false;
        action.Text=removing?"Removing…":update?"Updating…":"Installing…";
        Get<PathIcon>("Arrow").Visibility=Visibility.Collapsed;
        try{
            if(removing){
                Report(15,"Removing the app and shortcuts…");
                await Task.Run(()=>files.Remove());
                Report(100,"Scholar removed. Your workspace is preserved.");
                Text("Heading").Text="Scholar removed";
                Text("Summary").Text="You can close this window.";
                details.Text="Your local data and shared Windows components are still available.";
                action.Text="Close";finished=true;
            }else{
                Report(5,"Checking this PC…");
                await Task.Run(()=>Prerequisites.Ensure(Report));
                Report(78,"Installing Scholar and shortcuts…");
                await Task.Run(()=>files.Install());
                Report(100,"Opening Revanoid Scholar…");
                Process.Start(files.App);
                busy=false;View.Close();
            }
        }catch(Exception ex){
            Get<StackPanel>("Live").Visibility=Visibility.Collapsed;
            if(!removing)Get<TextBlock>("Agreement").Visibility=Visibility.Visible;
            action.Text="Retry";
            MessageBox.Show(View,ex.Message+"\n\nIf Scholar is open, close it before retrying.",View.Title,MessageBoxButton.OK,MessageBoxImage.Warning);
        }finally{
            busy=false;primary.IsEnabled=true;Get<Button>("Exit").IsEnabled=true;
            AutomationProperties.SetName(primary,action.Text);
        }
    }
    internal void Verify(){
        View.ShowInTaskbar=false;View.ShowActivated=false;View.Opacity=0;
        View.Show();View.UpdateLayout();
        var element=(FrameworkElement)View.Content;
        element.Measure(new Size(852,536));element.Arrange(new Rect(0,0,852,536));element.UpdateLayout();
        if(element.ActualHeight<500||primary.ActualHeight<45||!primary.IsEnabled)throw new InvalidOperationException("Incomplete setup layout.");
        if(!removing){
            if(Read("Terms").Length<250||Read("Privacy").Length<250)throw new InvalidOperationException("Incomplete legal notices.");
            foreach(string page in new[]{"Terms","Privacy"}){
                Document(page);
                if(Get<RichTextBox>("Doc").Document.Blocks.Count<4)throw new InvalidOperationException("Empty document");
                CloseDocument();
            }
            Check(false,false);Report(12,"Downloading .NET Framework 4.8 from Microsoft…");
        }
        View.Close();
    }
}
