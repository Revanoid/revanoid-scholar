using System;
using System.Globalization;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Media;
using System.Windows.Shapes;

// Render the cover at the screen's native resolution. No network or graphics runtime required.
internal static class CoverArt {
    static Color C(string value){return (Color)ColorConverter.ConvertFromString(value);}
    static Brush Solid(string value){return new SolidColorBrush(C(value));}
    static Brush Fade(string from,string to,double angle){return new LinearGradientBrush(C(from),C(to),angle);}
    static Pen Line(string color,double width){
        return new Pen(Solid(color),width){StartLineCap=PenLineCap.Round,EndLineCap=PenLineCap.Round,LineJoin=PenLineJoin.Round};
    }
    static void Shape(DrawingContext dc,string path,Brush fill,Pen edge){
        dc.DrawGeometry(fill,edge,Geometry.Parse(path));
    }
    static void Glow(DrawingContext dc,int x,int y,int w,int h,string color){
        var brush=new RadialGradientBrush(C(color),C("#0008B8B9"));
        dc.DrawEllipse(brush,null,new Point(x,y),w,h);
    }
    static void Star(DrawingContext dc,int x,int y,double r){
        dc.PushTransform(new TranslateTransform(x,y));
        dc.PushTransform(new ScaleTransform(r,r));
        Shape(dc,"M0,-1 Q0.1,-0.12 0.78,0 Q0.1,0.12 0,1 Q-0.1,0.12 -0.78,0 Q-0.1,-0.12 0,-1Z",Solid("#D3FFFA"),null);
        dc.Pop();dc.Pop();
    }
    internal static void Draw(Canvas parent){
        var art=new DrawingGroup();
        using(var dc=art.Open()){
            dc.DrawRectangle(Brushes.Transparent,null,new Rect(0,0,320,536));
            Glow(dc,280,145,250,290,"#2C17C9B5");
            Glow(dc,150,325,203,146,"#4830DBC6");
            var dots=new Random(274);
            for(int i=0;i<92;i++){
                int x=dots.Next(12,313),y=dots.Next(205,458);
                if(y>380&&dots.Next(2)==0)continue;
                double r=dots.NextDouble()*.8+.22;
                dc.DrawEllipse(Solid("#95B7F5F6"),null,new Point(x,y),r,r);
            }
            for(int i=0;i<18;i++){
                var curve=String.Format(CultureInfo.InvariantCulture,
                    "M-20,{0} C82,{1} 155,{2} 353,{3}",350+i*4,275+i*8,531-i*3,260+i*6);
                Shape(dc,curve,null,Line("#275DD8D3",.7));
            }
            dc.PushTransform(new RotateTransform(-28,163,317));
            dc.DrawEllipse(null,Line("#6178DCCB",.9),new Point(163,317),149,53);
            dc.DrawEllipse(Solid("#99F6E5"),null,new Point(283,285.5),3,3);
            dc.Pop();
            dc.PushTransform(new RotateTransform(32,163,322));
            dc.DrawEllipse(null,Line("#4674D6E4",.9),new Point(163,322),144,62);
            dc.Pop();
            Glow(dc,162,319,110,98,"#6535E7D0");
            // Curved page edges, spine and cloth cover.
            Shape(dc,"M38 406 Q103 390 151 407 Q160 417 169 407 Q221 390 282 406 L282 413 Q215 403 176 418 Q160 427 144 418 Q102 403 38 413Z",Fade("#4ACBC1","#0F6C86",78),Line("#68DDD2",1.2));
            Shape(dc,"M39 398 Q114 378 160 411 Q211 378 281 398 L281 407 Q216 398 170 411 Q160 419 150 411 Q105 397 39 407Z",Fade("#EEFFFF","#59B5B0",82),null);
            for(int side=0;side<2;side++){
                if(side==1)dc.PushTransform(new MatrixTransform(-1,0,0,1,320,0));
                Shape(dc,"M43 355 Q118 351 160 408 L160 412 Q117 392 43 400Z",Fade("#D5FFFA","#4BA4A9",76),Line("#CEFAF7",.7));
                for(int i=0;i<4;i++){
                    Shape(dc,String.Format(CultureInfo.InvariantCulture,
                        "M{0} {1} Q105 {2} 159 410",45+i,395-6*i,384-7*i),null,Line("#AFF5F2",1.25));
                }
                Shape(dc,"M53 336 Q115 339 160 407 Q111 368 53 378Z",Fade("#DBFFFC","#48A0AC",76),Line("#F3FFFC",.9));
                Shape(dc,"M64 322 Q127 340 160 406 Q114 356 64 358Z",Fade("#B7EFE8","#58B2B4",76),Line("#CFFBFA",.8));
                Shape(dc,"M75 312 Q121 326 160 392 L160 410 Q116 352 75 345Z",Fade(side==0?"#F6FFFF":"#BDFFEE","#46A8AE",55),Line("#E2FFFA",.95));
                Shape(dc,"M75 312 Q137 322 160 369 L160 405 Q128 335 75 312Z",Fade("#F1FFFF","#88DDCF",62),Line("#E3FFFC",.8));
                Shape(dc,"M75 312 Q132 336 160 406 Q108 351 48 370 L48 326 Q106 323 160 389 Q127 340 75 312Z",Fade("#EEFFFF","#7BCDC9",68),null);
                Shape(dc,"M48 326 C103 325 140 357 160 385 L160 409 Q120 355 48 370 Z",
                    Fade(side==0?"#E7FFF9":"#F6FFFF",side==0?"#77C7C5":"#99E4DA",35),Line("#F4FFFF",.95));
                for(int i=0;i<4;i++)Shape(dc,String.Format(CultureInfo.InvariantCulture,
                    "M60 {0} Q106 {1} 143 {2}",337+6*i,338+6*i,374+5*i),null,Line("#535095A2",.9));
                if(side==1)dc.Pop();
            }
            Glow(dc,160,350,59,87,"#87B5FFEC");
            Star(dc,160,284,20);Star(dc,194,249,7);Star(dc,118,272,5);
            Star(dc,246,290,5);Star(dc,82,240,4);Star(dc,154,232,3);Star(dc,65,285,6);
            Shape(dc,"M160 361 Q147 337 114 311 M160 368 C168 327 183 321 207 301 M159 360 L159 316",null,Line("#74B3FFE5",1.1));
            Star(dc,207,300,4);Star(dc,114,311,4);Star(dc,159,316,4);
        }
        art.Freeze();
        var layer=new Rectangle{Width=320,Height=536,Fill=new DrawingBrush(art){
            ViewboxUnits=BrushMappingMode.Absolute,Viewbox=new Rect(0,0,320,536),Stretch=Stretch.Fill}};
        parent.Children.Add(layer);
    }
}
