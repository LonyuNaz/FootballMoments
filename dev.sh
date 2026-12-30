#!/usr/bin/env bash
# Runs the API and the frontend together. Ctrl+C stops both.
set -euo pipefail
cd "$(dirname "$0")"

npm install --prefix FootballMoments.Presentation --no-audit --no-fund
dotnet build FootballMoments.Api

trap 'trap - EXIT; kill $(jobs -p) 2>/dev/null || true; wait' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

dotnet run --no-build --project FootballMoments.Api &
api=$!
# Not "npm run dev", which leaves Vite running when it is stopped.
(cd FootballMoments.Presentation && exec node_modules/.bin/vite) &
frontend=$!

# If either one stops, stop the other too. Not "wait -n": the Bash that comes with macOS doesn't have it.
while kill -0 "$api" 2>/dev/null && kill -0 "$frontend" 2>/dev/null; do
  sleep 1
done
