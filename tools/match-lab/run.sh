#!/usr/bin/env bash
# Build the instrumented copy of the game, play 12 x N matches headless, print the summary.
# Usage: ./run.sh [batches of 12 matches, default 2] [formation, e.g. 3-5-2]
set -e
cd "$(dirname "$0")"
python3 lab.py >/dev/null
sed -i "s/s\[ti\]={poss,/s[ti]={line:M.line[ti],poss,/" dbg.html
node run-matches.js "${1:-2}" ${2:-} >/dev/null
python3 crunch.py "db_${2:-base}.json"
