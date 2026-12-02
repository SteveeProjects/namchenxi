#!/usr/bin/env bash
set -euo pipefail
project="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
godot_bin="${GODOT_BIN:-godot}"
scratch="$(mktemp -d)"

check() {
  local label="$1"
  shift
  local log="$scratch/$label.log"
  if ! timeout 60s "$@" > "$log" 2>&1 || grep -Eiq 'SCRIPT ERROR|(^|[[:space:]])ERROR:|WARNING:.*deprecated' "$log"; then
    sed -n '1,200p' "$log" >&2
    exit 1
  fi
  if [[ "$label" == phase* ]]; then
    cat "$log"
    grep -Eq '^PHASE [123]: PASS$' "$log"
  fi
}

check import "$godot_bin" --headless --path "$project" --editor --import
while IFS= read -r -d '' script; do
  resource="res://${script#"$project"/}"
  check check-script "$godot_bin" --headless --path "$project" --check-only --script "$resource"
done < <(find "$project/scripts" "$project/tests" -name '*.gd' -print0)
for suite in phase1_smoke phase2_nam_smoke phase3_puzzles_smoke; do
  check "$suite" "$godot_bin" --headless --fixed-fps 60 --path "$project" --script "res://tests/$suite.gd"
done
printf 'Project checks passed. Logs: %s\n' "$scratch"
