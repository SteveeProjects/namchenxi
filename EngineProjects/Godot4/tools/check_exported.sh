#!/usr/bin/env bash
set -euo pipefail
project="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
godot_bin="${GODOT_BIN:-godot}"
scratch="$(mktemp -d)"
mkdir -p "$scratch/pc" "$scratch/pack"

unzip -q "$project/builds/TruongHoc_Godot47_Linux_x86_64.zip" -d "$scratch/pc"
cp -- "$project/builds/TruongHoc_Godot47.pck" "$scratch/pack/game.pck"
cp -- "$project/tests/phase1_smoke.gd" "$project/tests/phase2_nam_smoke.gd" \
  "$project/tests/phase3_puzzles_smoke.gd" "$scratch/pack/"

run_check() {
  local label="$1"
  shift
  local log="$scratch/$label.log"
  if ! timeout 45s "$@" > "$log" 2>&1 || grep -Eq 'SCRIPT ERROR|(^|[[:space:]])ERROR:' "$log"; then
    sed -n '1,200p' "$log" >&2
    exit 1
  fi
  cat "$log"
}

(cd "$scratch/pc" && run_check linux ./TruongHoc_Godot47.x86_64 --headless --quit-after 12)
for suite in phase1_smoke phase2_nam_smoke phase3_puzzles_smoke; do
  (
    cd "$scratch/pack"
    run_check "$suite" "$godot_bin" --headless --fixed-fps 60 --main-pack game.pck --script "$scratch/pack/$suite.gd"
    grep -Eq '^PHASE [123]: PASS$' "$scratch/$suite.log"
  )
done
printf 'Standalone exports passed. Logs: %s\n' "$scratch"
