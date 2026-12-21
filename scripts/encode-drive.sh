#!/bin/sh
# Shorten the cut to the overhead angle where the roadside canopy occludes the lens.
# Keep both sides of the audio edit aligned with the captured simulation clock.
set -eu
dir=${1:-test-results/drive}
out=${2:-drive.mp4}
ffmpeg -nostdin -loglevel error -y -framerate 20 -i "$dir/%04d.jpg" -i "$dir/drive.wav" \
  -filter_complex "[0:v]select='not(between(n,747,749))',setpts=N,scale=in_range=pc:out_range=tv,format=yuv420p,fade=t=out:st=44.90:d=0.60[v];[1:a]asplit[front][back];[front]atrim=end=37.375[a];[back]atrim=start=37.475,asetpts=PTS-STARTPTS[b];[a][b]acrossfade=d=0.05[sound]" \
  -map '[v]' -map '[sound]' -r 20 -fps_mode cfr -threads 3 -c:v libx264 -preset fast -crf 17 -movflags +faststart \
  -c:a aac -b:a 192k -metadata title='Kings of Kala | Reggie in Kalagun · Free Drive' "$out"
