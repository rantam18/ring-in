# Ring In

A New Year and Christmas video maker for small businesses, live at https://ringin.shop. It runs entirely in the browser: pick a design, add your details, and export an MP4.

- `index.html`: the page. Its security policy (CSP) lists every address the page may talk to; add new ones there.
- `app.js`: the editor. Shop settings (Payhip checkout link, support email, counter address) are at the top. `freeUntil` makes every download free until that moment, then the page goes back to the price by itself.
- `scenes.js`: the video designs and music. New designs are added to the `TEMPLATES` list. A `from` date keeps one hidden until that day.
- `lib/`: [Mediabunny](https://mediabunny.dev) and its AAC encoder (MPL-2.0), used to make the MP4.
- Downloads are counted by a small Google Apps Script web app ("Ring In counter - do not delete"). Its address is `counter` in the shop settings. If it is removed, nobody can unlock or download.
- `.github/workflows/watch.yml`: checks the live site every hour and opens an issue if it is down or altered.
- `tools/stamp.sh`: run before publishing, so visitors get new scripts straight away.
- `img/s/`: half-size copies used on the page. Exports use the full-size files in `img/`. If you change a picture, make both.
