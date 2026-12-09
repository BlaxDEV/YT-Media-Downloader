$ErrorActionPreference = "Stop"
$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
$BaseDir = Split-Path -Parent $ScriptDir

Write-Host "===================================================================="
Write-Host " Building YT Media Downloader Companion Server (Windows)"
Write-Host "===================================================================="

Write-Host "1. Compiling standalone Windows binary with PyInstaller..."
Set-Location $BaseDir
python -m PyInstaller --onefile --clean --noconsole --name "YTDownloader" --distpath "native-host" --icon "icon.ico" --version-file "scripts\version_info.txt" --collect-data "yt_dlp_ejs" --collect-submodules "yt_dlp" "linux-host\ytdl_host.py"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "2. Packaging with Inno Setup..."
# Look for Inno Setup in common locations
$InnoSetupPath = "${env:ProgramFiles(x86)}\Inno Setup 6\ISCC.exe"
if (-not (Test-Path $InnoSetupPath)) {
    $InnoSetupPath = "${env:ProgramFiles}\Inno Setup 6\ISCC.exe"
}
if (-not (Test-Path $InnoSetupPath)) {
    $InnoSetupPath = "$env:LOCALAPPDATA\Programs\Inno Setup 6\ISCC.exe"
}

if (-not (Test-Path $InnoSetupPath)) {
    Write-Error "Inno Setup compiler (ISCC.exe) not found. Please install Inno Setup 6."
    exit 1
}

$installerName = "Setup_YT_Downloader-Win-v1.3.5.exe"
$stagingDir = New-Item -ItemType Directory -Path (Join-Path ([IO.Path]::GetTempPath()) ("yt-downloader-" + [guid]::NewGuid()))
$stagedInstaller = Join-Path $stagingDir.FullName $installerName
try {
    & $InnoSetupPath "/O$($stagingDir.FullName)" "scripts\installer.iss"
    if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
    $outputDir = New-Item -ItemType Directory -Path (Join-Path $BaseDir "Output") -Force
    Move-Item -LiteralPath $stagedInstaller -Destination (Join-Path $outputDir.FullName $installerName) -Force
} finally {
    if (Test-Path -LiteralPath $stagedInstaller) { Remove-Item -LiteralPath $stagedInstaller }
    if (-not (Get-ChildItem -LiteralPath $stagingDir.FullName -Force)) {
        Remove-Item -LiteralPath $stagingDir.FullName
    }
}

Write-Host "===================================================================="
Write-Host " Build complete! Windows release ready at:"
Write-Host " Output\$installerName"
Write-Host "===================================================================="
