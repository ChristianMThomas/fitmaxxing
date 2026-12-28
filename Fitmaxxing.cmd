@echo off
rem Double-click to open Fitmaxxing in its own window, with the Discord status.
cd /d "%~dp0"
node scripts\desktop.mjs %* || pause
