#!/bin/sh
set -eu
cd "$(dirname "$0")"
exec python tools/serve_preview.py --bind "${NCX_BIND:-127.0.0.1}" --port "${1:-3000}"
