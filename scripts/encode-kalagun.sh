#!/bin/bash
set -eu
# Run from the project root with the capture directory and release directory.
frames=$1
dest=$2
if [ -f "$frames/film/00539.jpg" ] && [ "${ONLY:-}" != gameplay ];then
ffmpeg -hide_banner -loglevel error -threads 2 -framerate 18 -i "$frames/film/%05d.jpg" -i "$frames/city.wav" \
 -vf "scale=iw:ih:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,drawbox=x=0:y=0:w=iw:h=25:c=black:t=fill,drawbox=x=0:y=ih-25:w=iw:h=25:c=black:t=fill,ass=scripts/kalagun-titles.ass,fade=t=in:d=0.28,fade=t=out:st=29.36:d=0.64" \
 -c:v libx264 -threads 2 -preset medium -crf 15 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart -metadata title="Kings of Kala | Kalagun, New Haven" -y "$dest/Kings-of-Kala-City.mp4"
fi
if [ -f "$frames/gameplay/00642.jpg" ];then
ffmpeg -hide_banner -loglevel error -threads 2 -framerate 15 -i "$frames/gameplay/%05d.jpg" -i "$frames/street.wav" \
 -vf "scale=iw:ih:in_range=pc:out_range=tv:out_color_matrix=bt709,format=yuv420p,fade=t=in:d=0.2,fade=t=out:st=42.27:d=0.58" \
 -c:v libx264 -threads 2 -preset medium -crf 15 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a aac -b:a 192k -movflags +faststart -metadata title="Kings of Kala | Charles and Reggie | Delivery run" -y "$dest/Kings-of-Kala-City-Gameplay.mp4"
fi
