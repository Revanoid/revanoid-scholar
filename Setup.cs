using System;
using System.IO;
using System.Reflection;
using System.Windows.Forms;
using System.Diagnostics;
using Microsoft.Win32;
[assembly:AssemblyTitle("Revanoid Scholar Setup")]
[assembly:AssemblyCompany("Revanoid")]
[assembly:AssemblyVersion("1.0.0.0")]
static class Setup {
    const string Label="Revanoid Scholar";
    const string UninstallKey=@"Software\Microsoft\Windows\CurrentVersion\Uninstall\RevanoidScholar";
    static readonly string Base=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"Programs","Revanoid Scholar");
    static readonly string App=Path.Combine(Base,"Revanoid-Scholar.exe");
    static readonly string Installer=Path.Combine(Base,"Setup.exe");
    static string Link(Environment.SpecialFolder place){return Path.Combine(Environment.GetFolderPath(place),Label+".lnk");}
    static readonly Environment.SpecialFolder[] Places={Environment.SpecialFolder.DesktopDirectory,Environment.SpecialFolder.Programs};
    static void Shortcut(string link,bool remove){
        dynamic shell=Activator.CreateInstance(Type.GetTypeFromProgID("WScript.Shell"));
        dynamic shortcut=shell.CreateShortcut(link);
        if(File.Exists(link)&&!String.Equals((string)shortcut.TargetPath,App,StringComparison.OrdinalIgnoreCase))return;
        if(remove){if(File.Exists(link))File.Delete(link);return;}
        shortcut.TargetPath=App;shortcut.WorkingDirectory=Base;shortcut.IconLocation=App+",0";shortcut.Description=Label;shortcut.Save();
    }
    static void CheckFolder(){
        Directory.CreateDirectory(Base);
        if((File.GetAttributes(Base)&FileAttributes.ReparsePoint)!=0)throw new IOException("Choose a local installation directory.");
        foreach(var f in new[]{App,Installer})if(File.Exists(f)&&((File.GetAttributes(f)&FileAttributes.ReparsePoint)!=0||FileVersionInfo.GetVersionInfo(f).CompanyName!="Revanoid"))
            throw new IOException("An unrelated file already exists in the installation directory.");
    }
    [STAThread] static int Main(string[] args){
        bool test=Array.IndexOf(args,"--self-test")>=0;
        try{
            byte[] app;
            using(var s=Assembly.GetExecutingAssembly().GetManifestResourceStream("Scholar"))
                app=new BinaryReader(s).ReadBytes((int)s.Length);
            if(test){
                if(app.Length<100000||app[0]!=77||app[1]!=90)return 1;
                string link=Path.Combine(Path.GetTempPath(),Guid.NewGuid().ToString("N")+".lnk");
                Shortcut(link,false);
                if(!File.Exists(link))return 2;
                Shortcut(link,true);
                return File.Exists(link)?3:0;
            }
            CheckFolder();
            if(Array.IndexOf(args,"--uninstall")>=0){
                if(MessageBox.Show("Remove Revanoid Scholar and shortcuts? Encrypted workspaces stay on this device.",Label,MessageBoxButtons.YesNo)!=DialogResult.Yes)return 0;
                File.Delete(App);
                foreach(var place in Places)Shortcut(Link(place),true);
                Registry.CurrentUser.DeleteSubKeyTree(UninstallKey,false);
                MessageBox.Show("Scholar removed. You can delete the remaining Setup.exe after closing this message.",Label);
                return 0;
            }
            if(File.Exists(App)&&FileVersionInfo.GetVersionInfo(App).FileMajorPart>1)throw new IOException("A newer version is installed.");
            string temp=Path.Combine(Base,Guid.NewGuid().ToString("N")+".tmp");
            File.WriteAllBytes(temp,app);
            if(File.Exists(App))File.Replace(temp,App,null);else File.Move(temp,App);
            if(!String.Equals(Installer,Application.ExecutablePath,StringComparison.OrdinalIgnoreCase))File.Copy(Application.ExecutablePath,Installer,true);
            foreach(var place in Places)Shortcut(Link(place),false);
            using(var key=Registry.CurrentUser.CreateSubKey(UninstallKey)){
                key.SetValue("DisplayName",Label);key.SetValue("Publisher","Revanoid");key.SetValue("DisplayVersion","1.0.0");
                key.SetValue("DisplayIcon",App);key.SetValue("InstallLocation",Base);
                key.SetValue("UninstallString","\""+Installer+"\" --uninstall");
            }
            Process.Start(App);return 0;
        }catch(Exception e){
            if(!test)MessageBox.Show("Close any running copy of Scholar and retry.\n"+e.Message,Label);
            return 1;
        }
    }
}
