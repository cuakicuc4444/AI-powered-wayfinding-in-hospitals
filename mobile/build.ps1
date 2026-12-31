# Build app Android. Dùng: powershell -ExecutionPolicy Bypass -File build.ps1 [-Install]
# JDK, Gradle và SDK lấy ở D:\Android; đổi bằng tham số nếu máy khác để chỗ khác.
param([string]$Tools = 'D:\Android', [switch]$Install)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
$env:JAVA_HOME = "$Tools\jdk-17"
$env:CORDOVA_JAVA_HOME = $env:JAVA_HOME
$env:ANDROID_HOME = "$Tools\Sdk"
$env:GRADLE_USER_HOME = "$Tools\gradle-home"
$env:Path = "$env:JAVA_HOME\bin;$Tools\gradle-8.14.2\bin;$env:ANDROID_HOME\platform-tools;$env:Path"

function Invoke-Step([string]$Name, [scriptblock]$Run) {
  Write-Host "== $Name"
  & $Run
  if ($LASTEXITCODE) { throw "$Name bị lỗi (mã $LASTEXITCODE)" }
}

if (-not (Test-Path node_modules)) { Invoke-Step 'Cài gói npm' { npm.cmd ci --no-audit --no-fund } }
Invoke-Step 'Chép giao diện web' { node scripts/copy-web.mjs }
if (-not (Test-Path platforms\android)) { Invoke-Step 'Thêm nền Android' { npx.cmd cordova platform add android --no-telemetry } }
Invoke-Step 'Build' { npx.cmd cordova build android --debug --no-telemetry }
gradle.bat --stop | Out-Null # Gradle chạy nền giữ khoảng 2 GB RAM
$apk = Get-Item platforms\android\app\build\outputs\apk\debug\app-debug.apk
Write-Host ("APK: {0} ({1:N1} MB)" -f $apk.FullName, ($apk.Length / 1MB))
if ($Install) { Invoke-Step 'Cài lên điện thoại' { adb install -r $apk.FullName } }
