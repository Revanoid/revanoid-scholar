using System;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Threading.Tasks;
using System.Diagnostics;
using System.Windows.Forms;
[assembly:AssemblyTitle("Revanoid Scholar Setup")]
[assembly:AssemblyCompany("Revanoid")]
[assembly:AssemblyVersion("1.2.0.0")]
internal sealed class Setup:Form {
    readonly Color ink=Color.FromArgb(19,39,63),teal=Color.FromArgb(8,109,104);
    readonly ProgressBar progress=new ProgressBar();
    readonly Button install=new Button();
    readonly Label status=new Label();
    readonly InstallFiles files=new InstallFiles(null);
    bool busy;
    static Stream Resource(string key){return Assembly.GetExecutingAssembly().GetManifestResourceStream(key);}
    static string TextOf(string key){using(var reader=new StreamReader(Resource(key)))return reader.ReadToEnd();}
    private Label Line(string text,int y,int height,float size,bool bold=false){
        var label=new Label{Text=text,Location=new Point(32,y),Size=new Size(566,height),Font=new Font("Segoe UI",size,bold?FontStyle.Bold:FontStyle.Regular),ForeColor=ink};
        Controls.Add(label);return label;
    }
    private void Document(string title,string name,int x){
        var link=new LinkLabel{Text=title,Location=new Point(x,369),AutoSize=true,LinkColor=teal};
        link.LinkClicked+=(s,e)=>{
            using(var page=new Form{Text=title,StartPosition=FormStartPosition.CenterParent,Size=new Size(650,560),MinimizeBox=false,ShowInTaskbar=false}){
                page.Controls.Add(new TextBox{Dock=DockStyle.Fill,ReadOnly=true,Multiline=true,ScrollBars=ScrollBars.Vertical,Font=new Font("Segoe UI",11),BackColor=Color.White,Text=TextOf(name).Replace("\r","").Replace("\n","\r\n")});
                page.ShowDialog(this);
            }
        };
        Controls.Add(link);
    }
    Setup(){
        Text="Revanoid Scholar Setup";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition=FormStartPosition.CenterScreen;FormBorderStyle=FormBorderStyle.FixedDialog;
        MaximizeBox=false;BackColor=Color.White;Font=new Font("Segoe UI",10);
        AutoScaleDimensions=new SizeF(96,96);AutoScaleMode=AutoScaleMode.Dpi;ClientSize=new Size(630,510);
        using(var stream=Resource("Logo"))using(var img=Image.FromStream(stream))
            Controls.Add(new PictureBox{Image=new Bitmap(img),Location=new Point(30,18),Size=new Size(205,62),SizeMode=PictureBoxSizeMode.Zoom});
        var version=Line("SCHOLAR     /     1.2.0     /     WINDOWS x64",38,24,9,true);
        version.SetBounds(248,38,350,24);
        version.TextAlign=ContentAlignment.TopRight;version.ForeColor=teal;
        bool update=File.Exists(files.App);
        Line(update?"Update Revanoid Scholar":"Install Revanoid Scholar",101,45,21,true);
        Line("Plan your research, review documents and write offline.",152,29,11);
        Line("WINDOWS COMPONENTS",200,24,9,true).ForeColor=teal;
        Line(".NET Framework 4.8     ·     "+(Prerequisites.HasNet()?"Ready":"Will download and install"),226,25,10);
        Line("Microsoft WebView2    ·     "+(Prerequisites.HasWeb()?"Ready":"Will download and install"),251,25,10);
        Line("Setup adds desktop and Start menu shortcuts for this account. Missing components come from Microsoft and may need internet, administrator approval or a restart.",287,70,10);
        Document("Terms of use","Terms",32);Document("Privacy policy","Privacy",153);
        progress.SetBounds(32,402,566,6);Controls.Add(progress);
        status.SetBounds(32,431,334,66);status.Text=update?"Existing workspaces will be kept.":"Select Install and launch to accept the terms.";status.ForeColor=ink;
        Controls.Add(status);
        install.SetBounds(370,428,228,50);install.BackColor=teal;install.ForeColor=Color.White;
        install.FlatStyle=FlatStyle.Flat;install.FlatAppearance.BorderSize=0;install.Font=new Font("Segoe UI",11,FontStyle.Bold);
        install.Text=update?"Update and launch":"Install and launch";
        install.Click+=Install;Controls.Add(install);AcceptButton=install;
        FormClosing+=(s,e)=>{if(busy)e.Cancel=true;};
    }
    void Report(int value,string label){
        if(InvokeRequired){Invoke(new Action<int,string>(Report),value,label);return;}
        progress.Value=value;status.Text=label;
    }
    async void Install(object sender,EventArgs e){
        if(busy)return;
        busy=true;install.Enabled=false;install.Text="Setting up…";
        try{
            Report(5,"Checking this PC…");
            await Task.Run(()=>Prerequisites.Ensure(Report));
            Report(78,"Installing Scholar and shortcuts…");
            files.Install();
            Report(100,"Opening Revanoid Scholar…");
            Process.Start(files.App);busy=false;Close();
        }catch(Exception ex){
            Report(0,"Setup paused. Your workspace is preserved.");
            MessageBox.Show(this,ex.Message+"\n\nIf Scholar is open, close it before retrying.",Text,MessageBoxButtons.OK,MessageBoxIcon.Warning);
            busy=false;install.Enabled=true;install.Text="Retry";
        }
    }
    static int SelfTest(){
        string test=Path.Combine(Path.GetTempPath(),"ScholarCheck-"+Guid.NewGuid().ToString("N"));
        var files=new InstallFiles(test);
        using(var window=new Setup()){
            if(TextOf("Terms").Length<250||TextOf("Privacy").Length<250)return 1;
            using(var image=new Bitmap(window.Width,window.Height))window.DrawToBitmap(image,new Rectangle(0,0,window.Width,window.Height));
        }
        files.Install();files.Install();
        if(!File.Exists(files.App)||!File.Exists(files.Uninstaller)||!File.Exists(Path.Combine(test,"Revanoid Scholar.lnk")))return 2;
        files.Remove();
        return Directory.Exists(test)?3:0;
    }
    [STAThread] static int Main(string[] args){
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        bool testing=Array.IndexOf(args,"--self-test")>=0;
        bool unattended=args.Length==3&&args[0]=="--install"&&args[1]=="--accept-terms"&&args[2]=="--no-launch";
        try{
            if(testing)return SelfTest();
            if(unattended){
                Prerequisites.Ensure((percent,message)=>Console.WriteLine(message));
                new InstallFiles(null).Install();
                return 0;
            }
            Application.Run(new Setup());return 0;
        }catch(Exception e){
            if(testing||unattended)Console.Error.WriteLine(e.Message);
            else MessageBox.Show(e.Message,"Revanoid Scholar Setup");
            return 1;
        }
    }
}
