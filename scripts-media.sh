#!/bin/zsh
# Optimiza fotos y videos del material de Rosinelda para la web
set -e
SRC="/Users/lizita/Downloads/Rosinelda "
OUT=/Users/lizita/rosinelda/public/media
mkdir -p $OUT/fotos $OUT/videos $OUT/artes
F="$SRC/FOTOS DE PRODUCTO/fotografias exportadas"
typeset -A P
P=(copa-rosinelda "01 copa rosinelda/P1145962.jpg" copa-tropical "02 copa tropical/P1146080.jpg" copa-amor "03 copa amor/P1146094.jpg" copa-mix "04 copa mix/P1146137.jpg" copa-payaso "05 copa payaso/P1146156.jpg" banana-split "06 banana split/P1145977.jpg" fresas-con-crema "07 fresas con crema/P1146045.jpg" duraznos-con-crema "08 duraznos con crema/P1146166.jpg" ensalada-de-frutas "09 ensalada de frutas/P1144718.jpg" copa-frisky "10 copa frisky/P1145865.jpg" frozen-de-sabores "11 Frozen de sabores/P1144761.jpg" granizado-de-sabores "12 Granizados de sabores/P1146120 Granizados de sabores.jpg" granizado-natural "13 Granizado natural/P1146110 Granizados de sabores.jpg" helados-de-palo "14 Helados de palo/P1144726.jpg" sanduches "15 sanduches/P1144827.jpg" crepes "16 crepes/P1146006.jpg" waffles "17 waffles/P1145909.jpg" desayuno "18 desayuno/P1160659.jpg" affogato "19 afogato/P1144877.jpg" latte-frio "20 late frio/P1144848.jpg")
for k v in ${(kv)P}; do ffmpeg -loglevel error -y -i "$F/$v" -vf "scale=1200:-2" -q:v 4 "$OUT/fotos/$k.jpg"; done
A="$SRC/FOTOS DE PRODUCTO/ARTES FOTOGRÁFICOS"
ffmpeg -loglevel error -y -i "$A/ARTES Rosinelda 2da parte-09.jpg" -vf "scale=1200:-2" -q:v 4 "$OUT/fotos/mocaccino.jpg"
ffmpeg -loglevel error -y -i "$SRC/Copia de foto portada ROSINELDA v2.0-07.jpg" -vf "scale=1800:-2" -q:v 4 "$OUT/artes/portada.jpg"
ffmpeg -loglevel error -y -i "$SRC/Links/FRUTAS ALTA-03.png" -vf "scale=1800:-2" "$OUT/artes/frutas.png"
ffmpeg -loglevel error -y -i "$SRC/Copia de foto perfil y portada ROSINELDA_Mesa de trabajo 1 copia 3.jpg" -q:v 3 "$OUT/artes/logo-original.jpg"
V="$SRC/VIDEO PRODUCTOS"
ffmpeg -loglevel error -y -i "$V/video horizontal/video producto completo final 1.mp4" -an -vf "scale=1280:-2,fps=30" -c:v libx264 -preset slow -crf 30 -pix_fmt yuv420p -movflags +faststart "$OUT/videos/hero.mp4"
ffmpeg -loglevel error -y -ss 2 -i "$OUT/videos/hero.mp4" -frames:v 1 -q:v 4 "$OUT/videos/hero-poster.jpg"
ffmpeg -loglevel error -y -i "$V/video vertical/video productos vertical.mp4" -an -vf "scale=540:-2,fps=30" -c:v libx264 -preset slow -crf 30 -pix_fmt yuv420p -movflags +faststart "$OUT/videos/hero-vertical.mp4"
typeset -A VV
VV=(banana-split "banana split" copa-amor "copa amor" copa-frisky "copa frisky" copa-mix "copa mix_1" copa-payaso "copa payaso" copa-rosinelda "copa rosinelda" copa-tropical "copa tropical" crepes "crepes" desayuno "desayunos" duraznos-con-crema "duraznos con crema" ensalada-de-frutas "ensalda de frutas" fresas-con-crema "fresas con crema " frozen-de-sabores "frozen de sabores" granizado-de-sabores "granizado de sabares" granizado-natural "granizado natural" helados-de-palo "helados de palo" latte-frio "late frio " mocaccino "mocaccino" sanduches "sanduches" waffles "waffles")
for k v in ${(kv)VV}; do ffmpeg -loglevel error -y -i "$V/video individuales horizontal/$v.mp4" -an -vf "scale=640:-2,fps=30" -c:v libx264 -preset slow -crf 31 -pix_fmt yuv420p -movflags +faststart "$OUT/videos/$k.mp4"; done
du -sh $OUT/*; ls $OUT/fotos | wc -l; ls $OUT/videos | wc -l
