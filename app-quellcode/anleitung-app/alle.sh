#!/bin/bash
# Alle 33 Anleitungen erzeugen. Braucht: Python 3, Playwright mit Chromium, fontTools, qpdf, Schrift Inter (OTF),
# für ja/zh Noto Sans CJK, für th Noto Sans Thai.
cd "$(dirname "$0")"
V=${1:?Version angeben, z. B. ./alle.sh 2.25.1}
mkdir -p fonts
for w in Regular SemiBold Bold; do
  [ -f fonts/Inter-$w.ttf ] || python3 otf2ttf.py /usr/share/fonts/opentype/inter/Inter-$w.otf fonts/Inter-$w.ttf
done
L="de en it fr ru tr hr ar hi pl tl zh fa es nl fi ha yo ig sv nb is cs sk sl mk ja th af zu st xh sw"
for l in ja zh; do python3 gen.py $l $V >/dev/null; done; python3 cjkfont.py ja zh
for l in $L; do python3 gen.py $l $V && python3 topdf.py $l; done
