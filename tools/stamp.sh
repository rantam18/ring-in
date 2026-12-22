#!/bin/sh
# Run before publishing: gives app.js and scenes.js a new version tag, so browsers fetch the new files straight away.
cd "$(dirname "$0")/.." || exit 1
for f in app scenes; do v=$(sha256sum $f.js | cut -c1-8); sed -i "s#src=\"$f\.js[^\"]*\"#src=\"$f.js?v=$v\"#" index.html; done
