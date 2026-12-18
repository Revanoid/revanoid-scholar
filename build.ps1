param(
    [ValidateSet('Windows','Android','Both')] [string]$Target='Both',
    [string]$OutDir=(Join-Path $PSScriptRoot 'dist'),
    [string]$Sdk="$env:LOCALAPPDATA\Android\Sdk",
    [string]$Jdk="$env:ProgramFiles\Android\Android Studio\jbr",
    [string]$Keystore=$env:SCHOLAR_KEYSTORE,
    [string]$Platform='android-37.0',
    [string]$ToolsVersion='36.0.0'
)
$ErrorActionPreference='Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$utf=New-Object System.Text.UTF8Encoding($false)
$src=$PSScriptRoot
$out=[IO.Path]::GetFullPath($OutDir)
$tmp=Join-Path $out ('.build\'+[guid]::NewGuid().ToString('N'))
$web=Join-Path $tmp 'assets'
[IO.Directory]::CreateDirectory($web) | Out-Null
function Invoke-BuildTool([string]$Tool,[string[]]$Arguments) {
    & $Tool @Arguments
    if($LASTEXITCODE -ne 0){throw "$Tool failed with exit $LASTEXITCODE"}
}
Invoke-BuildTool (Get-Command node.exe).Source @("$src\tools\stage.cjs",$web)
if($Target -ne 'Android'){
    $views=Join-Path $web 'views.js'
    [IO.File]::WriteAllText($views,[IO.File]::ReadAllText($views).Replace('Revanoid Scholar '+[char]183+' 1.2.0','Revanoid Scholar '+[char]183+' 1.2.1'),$utf)
    $v='1.0.2365.46'
    $zip=Join-Path $out '.build\webview2.zip'
    if(!(Test-Path -LiteralPath $zip)){
        Invoke-WebRequest -UseBasicParsing "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$v/microsoft.web.webview2.$v.nupkg" -OutFile $zip
    }
    if((Get-FileHash -LiteralPath $zip).Hash -ne '1B0146D842344B8462520FB38AD8EFF46E52031C19B955376C227BEC619FAEFD'){throw 'WebView2 SDK checksum mismatch'}
    [IO.Compression.ZipFile]::ExtractToDirectory($zip,"$tmp\wv")
    $wvNotices="`n"+[IO.File]::ReadAllText("$tmp\wv\LICENSE.txt")+"`n"+[IO.File]::ReadAllText("$tmp\wv\NOTICE.txt")
    [IO.File]::AppendAllText("$web\policies.js",('policies.notices+='+($wvNotices | ConvertTo-Json -Compress)+';'),$utf)
    $core="$tmp\wv\lib\net45\Microsoft.Web.WebView2.Core.dll"
    $forms="$tmp\wv\lib\net45\Microsoft.Web.WebView2.WinForms.dll"
    $loader="$tmp\wv\runtimes\win-x64\native\WebView2Loader.dll"
    $flags=@('/nologo','/optimize+','/platform:x64','/target:winexe','/r:System.Windows.Forms.dll','/r:System.Drawing.dll',"/r:$core","/r:$forms","/win32icon:$src\assets\brand\scholar.ico","/out:$out\Revanoid-Scholar.exe")
    foreach($dll in @($core,$forms,$loader)){$flags+="/resource:$dll,$([IO.Path]::GetFileName($dll))"}
    foreach($f in Get-ChildItem -File -LiteralPath $web){$flags+="/resource:$($f.FullName),ui-$($f.Name)"}
    $flags+="$src\apps\windows\Windows.cs"
    $rsp=($flags|ForEach-Object {'"'+$_+'"'}) -join [Environment]::NewLine
    [IO.File]::WriteAllText("$tmp\win.rsp",$rsp,[Text.Encoding]::UTF8)
    Invoke-BuildTool "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" @("@$tmp\win.rsp")
    $common=@('/nologo','/optimize+','/platform:x64','/target:winexe','/r:System.Windows.Forms.dll','/r:Microsoft.CSharp.dll',"/win32icon:$src\assets\brand\scholar.ico")
    $framework="$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319"
    $common+=@('/r:System.Xaml.dll',"/r:$framework\WPF\PresentationFramework.dll","/r:$framework\WPF\PresentationCore.dll","/r:$framework\WPF\WindowsBase.dll",
        "/resource:$src\assets\brand\primary-logo-background.png,Logo","/resource:$src\assets\brand\scholar.ico,Icon","/resource:$src\installer\Setup.xaml,SetupView")
    $sources=@("$src\installer\InstallFiles.cs","$src\installer\Prerequisites.cs","$src\installer\SetupWindow.cs","$src\installer\Cover.cs")
    Invoke-BuildTool "$framework\csc.exe" ($common+@("/out:$out\Revanoid-Scholar-Uninstall.exe","$src\installer\Uninstall.cs")+$sources)
    Invoke-BuildTool "$framework\csc.exe" ($common+@("/resource:$out\Revanoid-Scholar-Uninstall.exe,Remover","/resource:$out\Revanoid-Scholar.exe,Scholar","/out:$out\Revanoid-Scholar-Setup.exe","/resource:$src\docs\TERMS.md,Terms","/resource:$src\docs\PRIVACY.md,Privacy","$src\installer\Setup.cs")+$sources)
    Get-FileHash "$out\Revanoid-Scholar.exe","$out\Revanoid-Scholar-Setup.exe"
}
if($Target -ne 'Windows'){
    if(!$Keystore -or !$env:SCHOLAR_STORE_PASS){throw 'Provide SCHOLAR_KEYSTORE and SCHOLAR_STORE_PASS for signing.'}
    $j="$Jdk\bin"
    $api="$Sdk\platforms\$Platform\android.jar"
    $tools="$Sdk\build-tools\$ToolsVersion"
    if($Target -eq 'Both'){Invoke-BuildTool (Get-Command node.exe).Source @("$src\tools\stage.cjs",$web)}
    foreach($d in @('classes','res\drawable')){[IO.Directory]::CreateDirectory("$tmp\$d")|Out-Null}
    Copy-Item -LiteralPath "$src\assets\brand\primary-logo-background.png" -Destination "$tmp\res\drawable\scholar.png"
    Invoke-BuildTool "$j\javac.exe" @('-encoding','UTF-8','-source','8','-target','8','-g:none','-Xlint:-options','-bootclasspath',"$api;$tools\core-lambda-stubs.jar",'-d',"$tmp\classes","$src\apps\android\Scholar.java","$src\apps\android\ShareProvider.java")
    Invoke-BuildTool "$j\jar.exe" @('cf',"$tmp\app.jar",'-C',"$tmp\classes",'.')
    Invoke-BuildTool "$j\java.exe" @('-Xmx256m','-cp',"$tools\lib\d8.jar",'com.android.tools.r8.D8','--release','--min-api','26','--lib',$api,'--output',$tmp,"$tmp\app.jar")
    Invoke-BuildTool "$tools\aapt2.exe" @('compile','--dir',"$tmp\res",'-o',"$tmp\res.zip")
    Invoke-BuildTool "$tools\aapt2.exe" @('link','-I',$api,'--manifest',"$src\apps\android\AndroidManifest.xml",'-A',$web,'-o',"$tmp\raw.apk","$tmp\res.zip")
    $pkg=[IO.Compression.ZipFile]::Open("$tmp\raw.apk",'Update')
    try{[void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($pkg,"$tmp\classes.dex",'classes.dex')}finally{$pkg.Dispose()}
    Invoke-BuildTool "$tools\zipalign.exe" @('-f','4',"$tmp\raw.apk","$tmp\aligned.apk")
    Invoke-BuildTool "$j\java.exe" @('-jar',"$tools\lib\apksigner.jar",'sign','--ks',$Keystore,'--ks-pass','env:SCHOLAR_STORE_PASS','--v4-signing-enabled','false','--out',"$out\Revanoid-Scholar.apk","$tmp\aligned.apk")
    Invoke-BuildTool "$j\java.exe" @('-jar',"$tools\lib\apksigner.jar",'verify','--verbose',"$out\Revanoid-Scholar.apk")
    Get-FileHash "$out\Revanoid-Scholar.apk"
}
