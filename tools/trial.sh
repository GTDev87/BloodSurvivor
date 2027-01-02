#!/bin/sh
# Balance: many nights with bots, four batches at once. tools/trial.sh [players] [nights per batch] [0: fuse nothing, 1: a pair in every safe house, 2: everything] [0: the graveyard, 1: the carnival straight away, 2: both, one after the other]
cd "$(dirname "$0")/.." && ~/.blood/bin/blood build tools/trial --opt 2 -o build/trial >/dev/null || exit 1
for s in 1 2 3 4; do build/trial "${1:-1}" "${2:-25}" $s "${3:-1}" "${4:-0}" > build/trial-$s.txt & done; wait
cat build/trial-1.txt; for s in 2 3 4; do head -1 build/trial-$s.txt; done
