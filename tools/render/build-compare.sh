#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
"${ZIG:-zig}" cc -nostdlib++ -lc -target wasm32-wasi -std=c++17 -O3 -ffast-math -fno-exceptions \
  -mexec-model=reactor -Wl,--export=prepare -Wl,--export=render -Wl,--strip-all \
  tools/render/compare.cpp -o docs/assets/compare.wasm
