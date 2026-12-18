using System;
using System.IO;
using System.Windows.Forms;
using System.Diagnostics;
using System.Reflection;
[assembly:AssemblyTitle("Revanoid Scholar Uninstaller")]
[assembly:AssemblyProduct("Revanoid Scholar")]
[assembly:AssemblyCompany("Revanoid")]
[assembly:AssemblyVersion("1.2.1.0")]
internal static class RemoveScholar {
    [STAThread] static int Main(string[] args){
        const string label="Uninstall Revanoid Scholar";
        bool unattended=args.Length==2&&args[0]=="--uninstall"&&args[1]=="--keep-data";
        try{
            var files=new InstallFiles(null);
            if(args.Length==1&&args[0]=="--self-test"){new SetupWindow(files,true).Verify();return 0;}
            // Windows locks a running executable. Use a temporary copy for removal.
            if(String.Equals(Application.ExecutablePath,files.Uninstaller,StringComparison.OrdinalIgnoreCase)){
                string temp=Path.Combine(Path.GetTempPath(),"Revanoid-Scholar-Uninstall-"+Guid.NewGuid().ToString("N")+".exe");
                File.Copy(Application.ExecutablePath,temp,false);
                Process.Start(temp,unattended?"--uninstall --keep-data":"");return 0;
            }
            if(!File.Exists(files.App)&&!File.Exists(files.Uninstaller)){
                if(!unattended)MessageBox.Show("No installation found for this Windows account.",label);
                return 0;
            }
            if(unattended){files.Remove();return 0;}
            return new System.Windows.Application().Run(new SetupWindow(files,true).View);
        }catch(Exception e){if(unattended||Array.IndexOf(args,"--self-test")>=0)Console.Error.WriteLine(e.Message);else MessageBox.Show("Close Scholar and retry.\n"+e.Message,label);return 1;}
    }
}
