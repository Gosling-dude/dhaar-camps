#!/bin/zsh
# Grades, resizes and encodes the source photos and clips into public/media.
# usage: scripts/build-media.sh <dir with source jpgs> <dir with source mp4s>
# Source files are not in the repo (see CREDITS.md for where each one came from).
set -e
SRC="$1"; VID="$2"
OUT="$(cd "$(dirname "$0")/.." && pwd)/public/media"
mkdir -p "$OUT"
TMP="$(mktemp -d)"

# One look per time of day, so photos from many cameras read as one set.
typeset -A GRADE
GRADE[cool]="eq=saturation=0.90:contrast=1.03,colorbalance=rs=-0.02:bs=0.05:rm=-0.01:bm=0.02:rh=0.02:bh=-0.01"
GRADE[green]="eq=saturation=0.86:contrast=1.04,colorbalance=rs=-0.01:bs=0.04:gm=-0.01:rh=0.03:bh=-0.02"
GRADE[warm]="eq=saturation=0.94:contrast=1.05,colorbalance=rs=-0.02:bs=0.06:rh=0.05:bh=-0.04"
GRADE[night]="eq=saturation=0.92:contrast=1.05,colorbalance=rs=-0.03:bs=0.05:bm=0.02"
GRADE[hdr]="eq=saturation=0.60:contrast=0.96:gamma=1.04,colorbalance=bs=0.04:rh=0.02"
GRADE[soft]="eq=saturation=0.74:contrast=0.98,colorbalance=bs=0.04:rh=0.02"

img() { # name src grade [large] [small]
  local name="$1" src="$SRC/$2.jpg" g="${GRADE[$3]}" lw="${4:-1600}" sw="${5:-800}"
  for w in $lw $sw; do
    ffmpeg -loglevel error -y -i "$src" -vf "scale='min($w,iw)':-2:flags=lanczos,$g" "$TMP/$name.png"
    cwebp -quiet -q 76 -m 6 "$TMP/$name.png" -o "$OUT/$name-$w.webp"
  done
}

# --- photos -----------------------------------------------------------------
img ridge-camp      us_ridge-sunrise      cool   1920 960
img inside-tent     us_inside-tent        night  1920 960

img spot-chilmiri   wm_chilmiri-pano      warm
img spot-tiger      us_tiger-falls        night  1200 700
img spot-deoban     wm_deoban-frh         hdr
img spot-lokhandi-b wm_snow-tracks        soft
img spot-budher     wm_moila-meadow       green
img spot-kanasar    us_foggy-forest       green

img food-rajma      us_rajma              warm
img food-maggi      us_maggi              warm

img night-range     us_night-range-tent   night  1920 960
img night-tent      us_night-yellow-tent  night  1200 700

img season-spring   us_rhododendron       green  1200 700
img season-monsoon  us_misty-deodar       green  1920 960
img season-autumn   wm_range-ridges       soft   1920 960

# --- video ------------------------------------------------------------------
enc=(-an -c:v libx264 -preset slow -pix_fmt yuv420p -movflags +faststart)

loop() { # name id start dur fade crf width grade  -> seamless crossfaded loop
  local name="$1" id="$2" ss="$3" d="$4" f="$5" crf="$6" w="$7" g="${GRADE[$8]}"
  local off=$(echo "$d - 2*$f" | bc -l)
  ffmpeg -loglevel error -y -ss "$ss" -t "$d" -i "$VID/$id.mp4" -filter_complex \
    "[0:v]fps=25,scale=$w:-2:flags=lanczos,$g,split[a][b];[a]trim=start=$f,setpts=PTS-STARTPTS[m];[b]trim=end=$f,setpts=PTS-STARTPTS[h];[m][h]xfade=transition=fade:duration=$f:offset=${off}[v]" \
    -map "[v]" "${enc[@]}" -crf "$crf" "$OUT/$name.mp4"
  poster "$name"
}
poster() { ffmpeg -loglevel error -y -ss 0.5 -i "$OUT/$1.mp4" -frames:v 1 "$TMP/$1.png"; cwebp -quiet -q 72 -m 6 "$TMP/$1.png" -o "$OUT/$1-poster.webp"; }

loop hero      3350  0   11.2 1.2 25 1600 cool    # moon over a snowy valley at first light
loop snowfall  35040 4   11   1.0 28 1280 cool    # snow falling in a foggy fir forest
loop campfire  47311 1   12   1.0 27 1280 warm    # fire with a tent behind it at blue hour
loop kettle    513   6   8    0.8 28 960  warm    # a hot drink poured by the fire

# pitching the tent: short as shot
ffmpeg -loglevel error -y -i "$VID/43141.mp4" -vf "fps=24,scale=960:-2:flags=lanczos,${GRADE[green]}" "${enc[@]}" -crf 27 "$OUT/pitch.mp4"; poster pitch
# star timelapse is 5 s: play it forwards then backwards so the loop has no jump
ffmpeg -loglevel error -y -i "$VID/15814.mp4" -filter_complex "[0:v]fps=30,scale=1600:-2:flags=lanczos,${GRADE[night]},split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1[v]" -map "[v]" "${enc[@]}" -crf 25 "$OUT/night.mp4"; poster night

rm -rf "$TMP"
du -sh "$OUT"; ls "$OUT" | wc -l
