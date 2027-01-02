#!/bin/sh
# Package the full square artwork for browser, home screen and Windows use.
set -eu
cd "$(dirname "$0")/../public"
for size in 180 192 512; do
  convert icon.png -resize "${size}x${size}" -strip "icon-$size.png"
done
# Leave the case corners inside Android's circular maskable safe area.
convert icon.png -resize 480x480 -background black -gravity center -extent 512x512 -strip icon-maskable.png
convert icon.png -strip -define icon:auto-resize=256,128,96,64,48,40,32,24,20,16 favicon.ico
