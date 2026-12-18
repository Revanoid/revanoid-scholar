// Render the actual embedded UI offscreen without installing anything.
using System;
using System.IO;
using System.Reflection;
using System.Windows;
using System.Windows.Media;
using System.Windows.Media.Imaging;

internal class InstallerPreview {
    const BindingFlags Flags=BindingFlags.NonPublic|BindingFlags.Instance;
    [STAThread] static void Main(string[] args){
        var assembly=Assembly.LoadFrom(args[0]);
        var type=assembly.GetType("SetupWindow",true);
        var files=Activator.CreateInstance(assembly.GetType("InstallFiles",true),Flags,null,new object[]{null},null);
        var mode=args.Length<3?"install":args[2];
        var instance=Activator.CreateInstance(type,Flags,null,new object[]{files,mode=="remove",(bool?)(mode=="update")},null);
        var window=(Window)type.GetField("View",Flags).GetValue(instance);
        if(mode=="missing")type.GetMethod("Check",Flags).Invoke(instance,new object[]{false,false});
        if(mode=="terms"||mode=="privacy")type.GetMethod("Document",Flags).Invoke(instance,new object[]{mode=="terms"?"Terms":"Privacy"});
        if(mode=="progress"){
            ((System.Windows.Controls.Button)window.FindName("Primary")).IsEnabled=false;
            ((System.Windows.Controls.TextBlock)window.FindName("ActionLabel")).Text="Installing…";
            ((FrameworkElement)window.FindName("Arrow")).Visibility=Visibility.Collapsed;
            type.GetMethod("Report",Flags).Invoke(instance,new object[]{52,"Checking Microsoft's digital signature…"});
        }
        var element=(FrameworkElement)window.Content;
        element.Measure(new Size(852,536));element.Arrange(new Rect(0,0,852,536));element.UpdateLayout();
        int dpi=args.Length>3?int.Parse(args[3]):96;
        var bitmap=new RenderTargetBitmap(852*dpi/96,536*dpi/96,dpi,dpi,PixelFormats.Pbgra32);
        bitmap.Render(element);
        var encoder=new PngBitmapEncoder();
        encoder.Frames.Add(BitmapFrame.Create(bitmap));
        using(var stream=File.Create(args[1]))encoder.Save(stream);
    }
}
