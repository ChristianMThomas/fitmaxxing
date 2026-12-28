@echo off
rem Double-click once: gets the app ready, puts a Fitmaxxing shortcut on the desktop, then opens it.
cd /d "%~dp0"

where node >nul 2>nul || (
  echo Fitmaxxing needs Node.js. Install it from https://nodejs.org, then run this again.
  pause
  exit /b 1
)

if not exist node_modules (
  echo Getting Fitmaxxing ready. This can take a few minutes the first time.
  call npm ci --no-audit --no-fund || (
    echo Something went wrong while downloading. Check your internet connection and try again.
    pause
    exit /b 1
  )
)

powershell -NoProfile -Command "$ErrorActionPreference = 'Stop'; $app = (Get-Location).Path; $link = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Fitmaxxing.lnk')); $link.TargetPath = Join-Path $app 'Fitmaxxing.cmd'; $link.WorkingDirectory = $app; $link.IconLocation = Join-Path $app 'assets\icon.ico'; $link.WindowStyle = 7; $link.Description = 'Open Fitmaxxing'; $link.Save()" || (
  echo The desktop shortcut could not be made. You can still open Fitmaxxing.cmd in this folder.
  pause
)

call Fitmaxxing.cmd
