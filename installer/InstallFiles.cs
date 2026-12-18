using System;
using System.Diagnostics;
using System.IO;
using System.Reflection;
using Microsoft.Win32;

// All destinations are fixed. No project directory is ever enumerated or removed.
internal sealed class InstallFiles {
    private readonly string folder,desktop,programs,registry;
    internal readonly string App,Uninstaller;
    const string Name="Revanoid Scholar";

    internal InstallFiles(string test){
        folder=test??Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs",Name);
        desktop=test??Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory,Environment.SpecialFolderOption.DoNotVerify);
        programs=test??Environment.GetFolderPath(Environment.SpecialFolder.Programs,Environment.SpecialFolderOption.DoNotVerify);
        registry=test==null?@"Software\Microsoft\Windows\CurrentVersion\Uninstall\RevanoidScholar":null;
        App=Path.Combine(folder,"Revanoid-Scholar.exe");
        Uninstaller=Path.Combine(folder,"Uninstall.exe");
    }
    private static void Link(string file,string target,bool remove){
        dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        dynamic link=shell.CreateShortcut(file);
        if(File.Exists(file)&&!String.Equals((string)link.TargetPath,target,StringComparison.OrdinalIgnoreCase))return;
        if(remove){if(File.Exists(file))File.Delete(file);return;}
        Directory.CreateDirectory(Path.GetDirectoryName(file));
        link.TargetPath=target;link.WorkingDirectory=Path.GetDirectoryName(target);link.IconLocation=target+",0";link.Description=Name;link.Save();
    }
    private void Check(){
        if(String.IsNullOrWhiteSpace(desktop)||String.IsNullOrWhiteSpace(programs)||!Path.IsPathRooted(folder))
            throw new IOException("Windows could not find the user folders for this account.");
        Directory.CreateDirectory(folder);
        if((File.GetAttributes(folder)&FileAttributes.ReparsePoint)!=0)throw new IOException("Installation path is redirected.");
        foreach(var file in new[]{App,Uninstaller,Path.Combine(folder,"Setup.exe")}){
            if(!File.Exists(file))continue;
            var meta=FileVersionInfo.GetVersionInfo(file);
            if((File.GetAttributes(file)&FileAttributes.ReparsePoint)!=0||meta.CompanyName!="Revanoid"||
               !(meta.FileDescription??"").StartsWith(Name,StringComparison.Ordinal))
                throw new IOException("An unrelated file exists at the installation location.");
            if(new Version(meta.FileMajorPart,meta.FileMinorPart,meta.FileBuildPart,meta.FilePrivatePart)>
               Assembly.GetExecutingAssembly().GetName().Version)
                throw new IOException("A newer release is installed.");
            using(var lockTest=File.Open(file,FileMode.Open,FileAccess.ReadWrite,FileShare.None)){}
        }
    }
    private static void Put(string name,string path){
        string tmp=path+"."+Guid.NewGuid().ToString("N");
        try{
            using(var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream(name))
            using(var file=File.Open(tmp,FileMode.CreateNew,FileAccess.Write))stream.CopyTo(file);
            if(File.Exists(path))File.Replace(tmp,path,null);else File.Move(tmp,path);
        }finally{if(File.Exists(tmp))File.Delete(tmp);}
    }
    internal void Install(){
        Check();
        Put("Scholar",App);Put("Remover",Uninstaller);
        Link(Path.Combine(desktop,Name+".lnk"),App,false);
        Link(Path.Combine(programs,Name+".lnk"),App,false);
        Link(Path.Combine(programs,"Uninstall "+Name+".lnk"),Uninstaller,false);
        if(registry!=null)using(var key=Registry.CurrentUser.CreateSubKey(registry)){
            key.SetValue("DisplayName",Name);key.SetValue("Publisher","Revanoid");
            key.SetValue("DisplayVersion",Assembly.GetExecutingAssembly().GetName().Version.ToString(3));key.SetValue("DisplayIcon",App);
            key.SetValue("InstallLocation",folder);key.SetValue("UninstallString","\""+Uninstaller+"\"");
            key.SetValue("URLInfoAbout","https://revanoid.com");
            key.SetValue("NoModify",1);key.SetValue("NoRepair",1);
        }
        string legacy=Path.Combine(folder,"Setup.exe");
        if(File.Exists(legacy))File.Delete(legacy);
    }
    internal void Remove(){
        Check();
        if(File.Exists(App))File.Delete(App);
        Link(Path.Combine(desktop,Name+".lnk"),App,true);
        Link(Path.Combine(programs,Name+".lnk"),App,true);
        Link(Path.Combine(programs,"Uninstall "+Name+".lnk"),Uninstaller,true);
        if(File.Exists(Uninstaller))File.Delete(Uninstaller);
        if(registry!=null)Registry.CurrentUser.DeleteSubKeyTree(registry,false);
        if(Directory.GetFileSystemEntries(folder).Length==0)Directory.Delete(folder);
    }
}
