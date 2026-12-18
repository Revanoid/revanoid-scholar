// Run only on a development PC to render the setup UI for the user guide.
using System;
using System.Drawing;
using System.Reflection;
using System.Windows.Forms;
internal class InstallerPreview {
    [STAThread] static void Main(string[] args){
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        var type=Assembly.LoadFrom(args[0]).GetType("Setup");
        using(var form=(Form)Activator.CreateInstance(type,true))
        using(var bitmap=new Bitmap(form.ClientSize.Width,form.ClientSize.Height)){
            form.FormBorderStyle=FormBorderStyle.None;
            form.Opacity=0; form.ShowInTaskbar=false;
            form.Show();form.PerformLayout();Application.DoEvents();
            form.DrawToBitmap(bitmap,new Rectangle(0,0,bitmap.Width,bitmap.Height));
            bitmap.Save(args[1],System.Drawing.Imaging.ImageFormat.Png);
        }
    }
}
