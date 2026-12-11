#!/bin/zsh
# Grades, resizes and encodes the source photos and clips into public/media.
# usage: scripts/build-media.sh <dir with source jpgs> <dir with source mp4s> [photos|video|spots]
# Source files are not in the repo (see CREDITS.md for where each one came from).
# The optional third argument rebuilds one group only.
set -e
SRC="$1"; VID="$2"; ONLY="${3:-all}"
want() { [[ "$ONLY" == all || "$ONLY" == "$1" ]]; }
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
GRADE[meadow]="eq=saturation=0.66:contrast=1.03:gamma=0.97,colorbalance=rs=-0.01:bs=0.05:gm=-0.04:rh=0.02:bh=-0.02"
GRADE[ember]="eq=saturation=0.82:contrast=1.04,colorbalance=rs=-0.02:bs=0.06:rm=-0.02:rh=0.03:bh=-0.03"
GRADE[snow]="eq=saturation=0.80:contrast=1.08:gamma=0.94,colorbalance=bs=0.05:bm=0.02:rh=0.01"
GRADE[fall]="eq=saturation=0.86:contrast=1.06:gamma=0.84,colorbalance=rs=-0.01:bs=0.04:gm=-0.01:rh=0.02:bh=-0.02"
GRADE[bloom]="eq=saturation=0.78:contrast=1.06:gamma=0.86,colorbalance=rs=-0.01:bs=0.04:rh=0.01:bh=-0.02"

img() { # name src grade [large] [small]
  local name="$1" src="$SRC/$2.jpg" g="${GRADE[$3]}" lw="${4:-1600}" sw="${5:-800}"
  for w in $lw $sw; do
    ffmpeg -loglevel error -y -i "$src" -vf "scale='min($w,iw)':-2:flags=lanczos,$g" "$TMP/$name.png"
    cwebp -quiet -q 76 -m 6 "$TMP/$name.png" -o "$OUT/$name-$w.webp"
  done
}

# --- photos -----------------------------------------------------------------
if want photos; then
img ridge-camp      us_ridge-sunrise      cool   1920 960
img inside-tent     us_inside-tent        night  1920 960

img food-rajma      us_rajma              warm
img food-maggi      us_maggi              warm

img night-range     us_night-range-tent   night  1920 960
img night-tent      us_night-yellow-tent  night  1200 700

img season-spring   us_rhododendron       green  1200 700
img season-monsoon  us_misty-deodar       green  1920 960
img season-autumn   wm_range-ridges       soft   1920 960
fi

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

if want video; then
loop hero      3350  0   11.2 1.2 25 1600 cool    # moon over a snowy valley at first light
loop snowfall  35040 4   11   1.0 28 1280 cool    # snow falling in a foggy fir forest
loop campfire  47311 1   12   1.0 27 1280 warm    # fire with a tent behind it at blue hour
loop kettle    513   6   8    0.8 28 960  warm    # a hot drink poured by the fire

# pitching the tent: short as shot
ffmpeg -loglevel error -y -i "$VID/43141.mp4" -vf "fps=24,scale=960:-2:flags=lanczos,${GRADE[green]}" "${enc[@]}" -crf 27 "$OUT/pitch.mp4"; poster pitch
# star timelapse is 5 s: play it forwards then backwards so the loop has no jump
ffmpeg -loglevel error -y -i "$VID/15814.mp4" -filter_complex "[0:v]fps=30,scale=1600:-2:flags=lanczos,${GRADE[night]},split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1[v]" -map "[v]" "${enc[@]}" -crf 25 "$OUT/night.mp4"; poster night
fi

# --- the six spots -----------------------------------------------------------
# Each spot is a short film: three shots that dissolve into one another and then back into the first,
# so the loop has no seam. Shots are cropped to the frame they are shown in (5:4, or 4:5 for the waterfall).
#   film name WxH[@OUTWxOUTH] crf  shot shot shot     where a shot is  id:start:seconds:crop_x:grade[:rev]
# WxH is the crop taken from each 1280x720 source; the optional second size enlarges it (the tall
# waterfall frame is only 576 px wide as cropped, which is thin for a large screen).
film() {
  local name="$1" size="${2%@*}" out="" crf="$3"
  [[ "$2" == *@* ]] && out="${2#*@}"
  shift 3
  local w="${size%x*}" h="${size#*x}" f=0.9 i=0 filt="" cur len off
  local -a inputs
  for shot in "$@"; do
    local -a s=("${(@s.:.)shot}")
    inputs+=(-ss "${s[2]}" -t "${s[3]}" -i "$VID/${s[1]}.mp4")
    filt+="[$i:v]fps=25,crop=$w:$h:${s[4]}:0"
    [[ -n "$out" ]] && filt+=",scale=${out%x*}:${out#*x}:flags=lanczos"
    filt+=",${GRADE[${s[5]}]}"
    [[ -n "${s[6]}" ]] && filt+=",reverse"
    filt+=",setpts=PTS-STARTPTS,format=yuv420p[s$i];"
    (( i == 0 )) && len=$(echo "${s[3]} - $f" | bc -l)
    i=$((i+1))
  done
  # the first shot gives up its opening moment; that piece goes on the very end to close the loop
  filt+="[s0]split[a][b];[a]trim=start=$f,setpts=PTS-STARTPTS[c0];[b]trim=end=$f,setpts=PTS-STARTPTS[s$i];"
  cur="c0"; local k=1
  for shot in "${@:2}" close; do
    off=$(echo "$len - $f" | bc -l)
    filt+="[$cur][s$k]xfade=transition=fade:duration=$f:offset=${off}[x$k];"
    if [[ "$shot" == close ]]; then len=$off; else local -a s=("${(@s.:.)shot}"); len=$(echo "$len + ${s[3]} - $f" | bc -l); fi
    cur="x$k"; k=$((k+1))
  done
  ffmpeg -loglevel error -y "${inputs[@]}" -filter_complex "${filt%;}" -map "[$cur]" "${enc[@]}" -crf "$crf" "$OUT/$name.mp4"
  poster "$name"
}

if want spots; then
# a green ridge above the cloud, the sun going down behind firs (a sunrise, played backwards), then the hills at dusk
film spot-chilmiri 900x720 27  18818:2:5.6:318:green  19243:6.5:5.6:40:ember:rev  5361:1:5.6:60:warm
# one tall white fall: where it sits in the forest, the column itself, and the pool it lands in
film spot-tiger    576x720@720x900 27  9919:1:5.4:352:green   20372:3:5.4:360:green       10144:4:5.4:330:fall
# forested ridges under a line of snow, the high peaks close, and cloud filling the valley at first light
film spot-deoban   900x720 27  3330:0.5:5.6:190:cool  14016:4:5.6:100:cool        48483:0.5:5.8:190:cool
# a car rounding a bend on a snowy mountain road, a forested mountainside above the cloud, a snow slope with tracks
film spot-lokhandi 900x720 28  3317:8.3:5.6:190:snow  3364:1:5.6:190:snow         3339:1:5.6:190:snow
# a meadow on a ridge among forested hills, horses grazing on it, and one in the flowers
film spot-budher   900x720 27  10098:1:5.8:190:green  17790:20.5:5.6:70:meadow    38374:8:5.6:75:bloom
# conifers above a valley with ridges beyond, a steep forested mountainside in mist, old trees on a slope
film spot-kanasar  900x720 28  28816:2:5.6:190:meadow 44616:2:5.6:330:green       50871:0.5:5.6:60:green
fi
