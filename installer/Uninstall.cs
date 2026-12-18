using System;
using System.IO;
using System.Windows.Forms;
using System.Diagnostics;
using System.Reflection;
[assembly:AssemblyTitle("Revanoid Scholar Uninstaller")]
[assembly:AssemblyCompany("Revanoid")]
[assembly:AssemblyVersion("1.1.1.0")]
internal static class RemoveScholar {
    [STAThread] static int Main(string[] args){
        const string label="Uninstall Revanoid Scholar";
        bool unattended=args.Length==2&&args[0]=="--uninstall"&&args[1]=="--keep-data";
        try{
            var files=new InstallFiles(null);
            if(args.Length==1&&args[0]=="--self-test")return 0;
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
            var result=unattended?DialogResult.Yes:MessageBox.Show("Remove Revanoid Scholar and its shortcuts for this account?\n\nYour local workspace, exported files and shared Microsoft components will stay on the PC.",label,MessageBoxButtons.YesNo,MessageBoxIcon.Question,MessageBoxDefaultButton.Button2);
            if(result!=DialogResult.Yes)return 0;
            files.Remove();
            if(!unattended)MessageBox.Show("Revanoid Scholar was removed. Your local data was preserved.",label);
            return 0;
        }catch(Exception e){if(unattended)Console.Error.WriteLine(e.Message);else MessageBox.Show("Close Scholar and retry.\n"+e.Message,label);return 1;}
    }
}
