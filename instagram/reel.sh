#!/usr/bin/env bash
# The 18 May reel: each frame drifts in slowly, fades into the next, over the sea from the site (Pixabay licence).
# node instagram/render.cjs first; then: bash instagram/reel.sh
set -e; cd "$(dirname "$0")/reel-18mai"
D=(4.5 4 4.5 4.5 3.5); F=30; X=0.8
args=(); filt=""
for i in 1 2 3 4 5; do
  d=${D[$((i-1))]}; n=$(python3 -c "print(int($d*$F))")
  args+=(-loop 1 -t "$d" -i "frames/$i.png")
  filt+="[$((i-1)):v]scale=2160:3840,zoompan=z='1+0.06*on/$n':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=$n:s=1080x1920:fps=$F,setsar=1,format=yuv420p[v$i];"
done
off=0; prev=v1
for i in 2 3 4 5; do
  off=$(python3 -c "print(round($off+${D[$((i-2))]}-$X,2))")
  filt+="[$prev][v$i]xfade=transition=fade:duration=$X:offset=$off[x$i];"; prev=x$i
done
total=$(python3 -c "print(round(sum([$(IFS=,; echo "${D[*]}")])-4*$X,2))")
filt+="[$prev]fade=t=in:st=0:d=0.8,fade=t=out:st=$(python3 -c "print($total-1)"):d=1[vout];[5:a]atrim=0:$total,afade=t=in:d=1.5,afade=t=out:st=$(python3 -c "print($total-1.5)"):d=1.5,volume=0.8[aout]"
ffmpeg -y -loglevel error "${args[@]}" -i ../../public/audio/sea.mp3 -filter_complex "$filt" -map "[vout]" -map "[aout]" \
  -c:v libx264 -preset slow -crf 19 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart -t "$total" reel-18mai.mp4
echo "reel-18mai.mp4 ($total s)"
