# Install on disposable hosted Windows VMs only. The test never removes existing installations.
param([Parameter(Mandatory=$true)][string]$Binaries)
$ErrorActionPreference='Stop'
if($env:GITHUB_ACTIONS -ne 'true' -or $env:RUNNER_ENVIRONMENT -ne 'github-hosted' -or $env:RUNNER_OS -ne 'Windows'){throw 'Run only on a disposable GitHub-hosted Windows runner.'}
$bin=(Resolve-Path -LiteralPath $Binaries).Path
$appDir=Join-Path $env:LOCALAPPDATA 'Programs\Revanoid Scholar'
$dataDir=Join-Path $env:LOCALAPPDATA 'Revanoid\Scholar'
$key='HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\RevanoidScholar'
$desktop=[Environment]::GetFolderPath('DesktopDirectory','DoNotVerify')
$menu=[Environment]::GetFolderPath('Programs','DoNotVerify')
$links=@("$desktop\Revanoid Scholar.lnk","$menu\Revanoid Scholar.lnk","$menu\Uninstall Revanoid Scholar.lnk")
foreach($item in @($appDir,$dataDir,$key)+$links){if(Test-Path -LiteralPath $item){throw "Existing Scholar installation. Stopping."}}
$setup=Join-Path $bin 'Revanoid-Scholar-Setup.exe'
$app=Join-Path $appDir 'Revanoid-Scholar.exe'
$uninstall=Join-Path $appDir 'Uninstall.exe'
function Invoke-ScholarProgram([string]$Program,[string[]]$Options,[switch]$CheckView){
    $log=Join-Path $env:RUNNER_TEMP ([guid]::NewGuid().ToString('N'))
    $p=Start-Process -FilePath $Program -ArgumentList $Options -WindowStyle Hidden -PassThru -Wait -RedirectStandardOutput "$log.out" -RedirectStandardError "$log.err"
    Get-Content "$log.out","$log.err"
    if($CheckView -and $p.ExitCode -eq 5){Write-Warning 'WebView opened and loaded all reader modules. No desktop capture affinity in this host session.';return}
    if($p.ExitCode -ne 0){
        if($CheckView -and (Test-Path -LiteralPath "$dataDir\Smoke\error.txt")){Get-Content "$dataDir\Smoke\error.txt" -TotalCount 8}
        throw "$Program exited with code $($p.ExitCode)"
    }
}
function Test-ScholarInstallation{
    if((Get-ItemProperty -LiteralPath $key).DisplayVersion -ne '1.2.1'){throw 'Wrong Windows registration'}
    if((Get-FileHash $app).Hash -ne (Get-FileHash "$bin\Revanoid-Scholar.exe").Hash){throw 'Installed application differs'}
    if((Get-FileHash $uninstall).Hash -ne (Get-FileHash "$bin\Revanoid-Scholar-Uninstall.exe").Hash){throw 'Installed uninstaller differs'}
    $shell=New-Object -ComObject WScript.Shell
    foreach($link in $links){
        $expected=if($link.EndsWith('Uninstall Revanoid Scholar.lnk')){$uninstall}else{$app}
        if(!(Test-Path -LiteralPath $link) -or $shell.CreateShortcut($link).TargetPath -ne $expected){throw "Shortcut target mismatch for $link"}
    }
}
Write-Host "Clean Scholar profile on $((Get-CimInstance Win32_OperatingSystem).Caption)"
$wv='Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}'
function Show-Components {
    $net=(Get-ItemProperty -LiteralPath 'HKLM:\SOFTWARE\Microsoft\NET Framework Setup\NDP\v4\Full').Release
    $web=@(Get-ItemProperty -LiteralPath "HKLM:\SOFTWARE\WOW6432Node\$wv","HKCU:\Software\$wv" -ErrorAction SilentlyContinue | ForEach-Object {$_.pv})
    Write-Host "Framework release $net. WebView2 versions [$web]"
}
Show-Components
foreach($binary in Get-ChildItem -LiteralPath $bin -Filter *.exe){
    if($binary.VersionInfo.ProductName -ne "Revanoid Scholar" -or $binary.VersionInfo.ProductVersion -notlike "1.2.1*"){throw "Unexpected product metadata"}
}
Invoke-ScholarProgram $setup @('--self-test')
Invoke-ScholarProgram "$bin\Revanoid-Scholar-Uninstall.exe" @('--self-test')
Invoke-ScholarProgram $setup @('--install','--accept-terms','--no-launch')
Show-Components
Test-ScholarInstallation
Write-Host 'PASS install, payload hashes, registry entry and three shortcuts'
Invoke-ScholarProgram $app @('--self-test') -CheckView
Write-Host 'PASS installed app startup, IndexedDB, WebCrypto and viewer modules'
[void][IO.Directory]::CreateDirectory("$dataDir\Main")
$marker=Join-Path $dataDir 'Main\test-marker.txt'
[IO.File]::WriteAllText($marker,'Synthetic test only')
Invoke-ScholarProgram $setup @('--install','--accept-terms','--no-launch')
Test-ScholarInstallation
if([IO.File]::ReadAllText($marker) -ne 'Synthetic test only'){throw 'User data changed during update'}
Write-Host 'PASS reinstall and workspace preservation'
Invoke-ScholarProgram $uninstall @('--uninstall','--keep-data')
for($i=0;$i -lt 30 -and (Test-Path -LiteralPath $key);$i++){Start-Sleep -Milliseconds 500}
foreach($item in @($app,$uninstall,$key)+$links){if(Test-Path -LiteralPath $item){throw "Uninstall left $item"}}
if([IO.File]::ReadAllText($marker) -ne 'Synthetic test only'){throw 'Uninstall changed the workspace'}
Write-Host 'PASS removal of binaries, shortcuts and registration with retained workspace'
