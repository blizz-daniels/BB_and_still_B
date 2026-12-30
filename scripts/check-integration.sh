#!/bin/bash
# Run from the game checkout with Playwright Chromium and the private tables.
set -euo pipefail
out=${1:?Specify a fresh directory for both controller traces}
mkdir -p "$out"
for id in charles reggie; do
  for part in impact-trace police-escape-trace daily-car-trace daily-test-trace daily-extra-trace study-pace traversal equipment; do
    name="${part%-trace}"
    dest="$out/r-$id-$name-film"
    echo "$id $part"
    if ! node scripts/capture-west-action.mjs "stride-$id-$part" "$dest" >"$dest.log" 2>&1;then
      tail -10 "$dest.log" | cut -c1-185
      exit 1
    fi
  done
done
node scripts/check-daily.mjs "$out"
node scripts/check-impact.mjs "$out"/r-*-police-escape-film/trace.json "$out"/r-*-impact-film/trace.json
node scripts/check-source-playback.mjs "$out"/r-{charles,reggie}-study-pace-film "$out"/r-{charles,reggie}-traversal-film
node scripts/check-parkour.mjs "$out"/r-{charles,reggie}-traversal-film
for id in charles reggie;do
 mkdir -p "$out/equipment-$id"
 cp "$out/r-$id-equipment-film/trace.json" "$out/equipment-$id/trace.json"
done
node scripts/check-equipment.mjs "$out/equipment"
