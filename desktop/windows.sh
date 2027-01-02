#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
node desktop/bundle.mjs
convert public/icon.png -define icon:auto-resize=256,128,64,48,32,16 dist/portable/app.ico
cd dist/portable
zig rc /fo app.res ../../desktop/assets.rc
zig cc -target x86_64-windows-gnu -Os -s -Wl,--subsystem,windows ../../desktop/launcher.c app.res -lshlwapi -lshell32 -luser32 -o ShoeBabyDesignLab.exe
