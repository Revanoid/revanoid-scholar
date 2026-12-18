using System;
using System.IO;
using System.Reflection;
using System.Windows;
[assembly:AssemblyTitle("Revanoid Scholar Setup")]
[assembly:AssemblyProduct("Revanoid Scholar")]
[assembly:AssemblyCompany("Revanoid")]
[assembly:AssemblyVersion("1.2.1.0")]
internal static class Setup {
    static int SelfTest(){
        string test=Path.Combine(Path.GetTempPath(),"ScholarCheck-"+Guid.NewGuid().ToString("N"));
        var files=new InstallFiles(test);
        new SetupWindow(files,false,false).Verify();
        new SetupWindow(files,false,true).Verify();
        files.Install();files.Install();
        if(!File.Exists(files.App)||!File.Exists(files.Uninstaller)||!File.Exists(Path.Combine(test,"Revanoid Scholar.lnk")))return 2;
        files.Remove();
        return Directory.Exists(test)?3:0;
    }
    [STAThread] static int Main(string[] args){
        bool testing=Array.IndexOf(args,"--self-test")>=0;
        bool unattended=args.Length==3&&args[0]=="--install"&&args[1]=="--accept-terms"&&args[2]=="--no-launch";
        try{
            if(testing)return SelfTest();
            if(unattended){
                Prerequisites.Ensure((percent,message)=>Console.WriteLine(message));
                new InstallFiles(null).Install();
                return 0;
            }
            return new Application().Run(new SetupWindow(new InstallFiles(null),false).View);
        }catch(Exception e){
            if(testing||unattended)Console.Error.WriteLine(e.Message);
            else MessageBox.Show(e.Message,"Revanoid Scholar Setup");
            return 1;
        }
    }
}
