#!/bin/bash
# usage: tools/shot.sh "<query string without ?>" out.png [w h] [vt]
cd "$(dirname "$0")/.."; S=/private/tmp/claude-501/s/176676077616/scratchpad
W=${3:-1440}; H=${4:-900}; VT=${5:-6000}
U="file://$(pwd)/index.html?$1"
D=$S/chrome_$$_$RANDOM; mkdir -p $D
perl -e "alarm 60; exec @ARGV" "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" --headless=new --use-angle=metal --enable-gpu --ignore-gpu-blocklist --allow-file-access-from-files --autoplay-policy=no-user-gesture-required --window-size=$W,$H --virtual-time-budget=$VT --hide-scrollbars --user-data-dir=$D --screenshot="$2" --dump-dom "$U" 2>/dev/null | grep -o '<title>[^<]*</title>'
rm -rf $D
