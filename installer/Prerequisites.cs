using System;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Runtime.InteropServices;
using System.Security.Cryptography.X509Certificates;
using Microsoft.Win32;

internal static class Prerequisites {
    private const string Client=@"Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}";
    private const string NetLink="https://go.microsoft.com/fwlink/?linkid=2088631";
    private const string WebLink="https://go.microsoft.com/fwlink/p/?LinkId=2124703";

    internal static bool HasNet(){
        object v=Registry.GetValue(@"HKEY_LOCAL_MACHINE\SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full","Release",0);
        return Convert.ToInt32(v)>=528040;
    }
    internal static bool HasWeb(){
        foreach(string key in new[]{@"HKEY_LOCAL_MACHINE\SOFTWARE\WOW6432Node\",@"HKEY_CURRENT_USER\Software\"}){
            Version v;
            if(Version.TryParse(Registry.GetValue(key+Client,"pv","") as string,out v)&&v.Major>=120)return true;
        }
        return false;
    }

    [StructLayout(LayoutKind.Sequential,CharSet=CharSet.Unicode)]
    private class FileInfoTrust {
        public uint Size=(uint)Marshal.SizeOf(typeof(FileInfoTrust));
        [MarshalAs(UnmanagedType.LPWStr)] public string File;
        public IntPtr FileHandle=IntPtr.Zero;
        public IntPtr Subject=IntPtr.Zero;
    }
    [StructLayout(LayoutKind.Sequential)]
    private struct TrustData {
        public uint Size;
        public IntPtr Policy,Client;
        public uint Ui, Revocation, Choice;
        public IntPtr File;
        public uint Action;
        public IntPtr State,Url;
        public uint Flags,Context;
        public IntPtr Settings;
    }
    [DllImport("wintrust.dll",ExactSpelling=true)]
    private static extern int WinVerifyTrust(IntPtr handle,ref Guid action,ref TrustData data);
    internal static void VerifyMicrosoft(string path){
        Guid verify=new Guid("00AAC56B-CD44-11D0-8CC2-00C04FC295EE");
        var file=new FileInfoTrust{File=path};
        IntPtr ptr=Marshal.AllocHGlobal((int)file.Size);
        try{
            Marshal.StructureToPtr(file,ptr,false);
            var data=new TrustData{Size=(uint)Marshal.SizeOf(typeof(TrustData)),Ui=2,Revocation=1,Choice=1,File=ptr,Action=0,Flags=0x80};
            int status=WinVerifyTrust(new IntPtr(-1),ref verify,ref data);
            if(status!=0)throw new InvalidDataException("Windows could not verify the Microsoft installer signature. Check network access and the PC clock, then retry.");
            var cert=new X509Certificate2(X509Certificate.CreateFromSignedFile(path));
            if(cert.GetNameInfo(X509NameType.SimpleName,false)!="Microsoft Corporation")
                throw new InvalidDataException("Unexpected publisher. The download was not run.");
        }finally{Marshal.DestroyStructure(ptr,typeof(FileInfoTrust));Marshal.FreeHGlobal(ptr);}
    }

    private static void Install(bool net,Action<int,string> report){
        string label=net?".NET Framework 4.8":"WebView2 Runtime";
        string temp=Path.Combine(Path.GetTempPath(),"Revanoid-"+Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(temp);
        string file=Path.Combine(temp,net?"NDP48.exe":"MicrosoftEdgeWebview2Setup.exe");
        try{
            report(net?12:43,"Downloading "+label+" from Microsoft…");
            ServicePointManager.SecurityProtocol=SecurityProtocolType.Tls12;
            using(var web=new WebClient())web.DownloadFile(net?NetLink:WebLink,file);
            using(var held=new FileStream(file,FileMode.Open,FileAccess.Read,FileShare.Read)){
                report(net?20:52,"Checking Microsoft's digital signature…");
                VerifyMicrosoft(file);
                report(net?30:64,"Installing "+label+"…");
                var info=new ProcessStartInfo(file,net?"/passive /norestart":"/silent /install");
                info.UseShellExecute=true;
                if(net)info.Verb="runas";
                using(var proc=Process.Start(info)){
                    proc.WaitForExit();
                    if(proc.ExitCode==3010||proc.ExitCode==1641)
                        throw new InvalidOperationException("Restart Windows and run Setup again to finish.");
                    if(proc.ExitCode!=0||!(net?HasNet():HasWeb()))
                        throw new InvalidOperationException(label+" could not be confirmed. Exit code "+proc.ExitCode+". Check your network and administrator permissions, then retry.");
                }
            }
        }finally{
            try{File.Delete(file);Directory.Delete(temp);}catch(IOException){}catch(UnauthorizedAccessException){}
        }
    }
    internal static void Ensure(Action<int,string> report){
        if(!HasNet())Install(true,report);
        if(!HasWeb())Install(false,report);
    }
}
