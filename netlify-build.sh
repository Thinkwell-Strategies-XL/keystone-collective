#!/usr/bin/env bash
# Netlify build: the landing page as it is, plus the React + Expo web app under /app.
set -euo pipefail
rm -rf _site && mkdir -p _site
cp index.html _site/
cp -r css js img photos _site/
[ -f favicon.ico ] && cp favicon.ico _site/ || true
cd app
npm ci --no-audit --no-fund
EXPO_OFFLINE=1 npx expo export -p web --output-dir ../_site/app
