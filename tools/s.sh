#!/bin/bash
# capturas da cena parada: tools/s.sh <pasta> '<json de posicoes>' '?t=dia|tarde'
cd "$(dirname "$0")/.." && npx esbuild src/test.js --bundle --format=esm --outfile=public/test.js --log-level=warning && node tools/shot.cjs "$1" "$2" "$3" 2>&1 | grep -v ReadPixels
