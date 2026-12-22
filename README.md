# Ring In

A New Year and Christmas video maker for small businesses, live at https://ringin.shop. It runs entirely in the browser: pick a design, add your details, and export an MP4.

- `index.html`: the page. Shop settings (Payhip checkout link, support email) are near the top of its script.
- `scenes.js`: the video designs and music. New designs are added to the `TEMPLATES` list. A `from` date keeps one hidden until that day.
- `lib/`: [Mediabunny](https://mediabunny.dev) and its AAC encoder (MPL-2.0), used to make the MP4.
- Downloads are counted by a small Google Apps Script web app ("Ring In counter - do not delete"). Its address is `counter` in the shop settings. If it is removed, nobody can unlock or download.
