#!/usr/bin/env bash
set -euo pipefail

project="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
out="$project/builds"
godot_bin="${GODOT_BIN:-godot}"
mode="${GODOT_ANDROID_EXPORT_MODE:---export-debug}"

if [[ "$mode" != --export-debug && "$mode" != --export-release ]]; then
  printf '%s\n' 'GODOT_ANDROID_EXPORT_MODE must be --export-debug or --export-release.' >&2
  exit 2
fi
if [[ "$("$godot_bin" --version)" != 4.7.2.stable.* ]]; then
  printf '%s\n' 'This release uses Godot 4.7.2-stable and the matching templates.' >&2
  exit 2
fi
if (( $# == 0 )); then
  set -- pck web linux windows android
fi

mkdir -p "$out"
cp -- "$project/../../.nojekyll" "$out/.gdignore"
godot_log="$(mktemp)"
trap 'rm -f -- "$godot_log"' EXIT

run_godot() {
  "$godot_bin" --headless --path "$project" "$@" 2>&1 | tee "$godot_log"
  if grep -Eq '^[[:space:]]*(SCRIPT ERROR|ERROR):' "$godot_log"; then
    printf '%s\n' 'Godot reported an error during packaging.' >&2
    exit 1
  fi
}

run_godot --editor --import

archive() {
  local filename="$1" in_directory="$2" scratch
  shift 2
  scratch="$(mktemp -d "$out/.pack.XXXXXX")"
  (cd "$in_directory" && zip -q "$scratch/$filename" "$@")
  mv -- "$scratch/$filename" "$out/$filename"
  rmdir -- "$scratch"
}

for target in "$@"; do
  case "$target" in
    pck)
      run_godot --export-pack Linux "$out/TruongHoc_Godot47.pck"
      test -s "$out/TruongHoc_Godot47.pck"
      ;;
    web)
      mkdir -p "$out/web"
      run_godot --export-release Web "$out/web/index.html"
      cp -- "$project/../../.nojekyll" "$out/web/.nojekyll"
      for extension in html js wasm pck; do test -s "$out/web/index.$extension"; done
      archive TruongHoc_Godot47_Web.zip "$out/web" .nojekyll index.html index.js index.wasm index.pck \
        index.audio.worklet.js index.audio.position.worklet.js index.png index.icon.png index.apple-touch-icon.png
      ;;
    linux)
      mkdir -p "$out/linux"
      run_godot --export-release Linux "$out/linux/TruongHoc_Godot47.x86_64"
      archive TruongHoc_Godot47_Linux_x86_64.zip "$out/linux" TruongHoc_Godot47.x86_64 TruongHoc_Godot47.pck
      ;;
    windows)
      mkdir -p "$out/windows"
      run_godot --export-release Windows "$out/windows/TruongHoc_Godot47.exe"
      archive TruongHoc_Godot47_Windows_x86_64.zip "$out/windows" TruongHoc_Godot47.exe TruongHoc_Godot47.pck
      ;;
    android)
      run_godot "$mode" Android "$out/TruongHoc_Godot47.apk"
      test -s "$out/TruongHoc_Godot47.apk"
      ;;
    *)
      printf 'Unknown export target: %s\n' "$target" >&2
      exit 2
      ;;
  esac
done
