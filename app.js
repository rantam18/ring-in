{
// ---------- Shop settings: change these ----------
const SHOP = {
  checkout: 'https://payhip.com/b/v2OL3',   // Payhip product page: takes the payment and gives each buyer a code
  email: 'teenengineers18@gmail.com',    // support email shown in the footer
  price: '$10', sale: '$5', saleEnds: '2027-01-31',   // last day of the sale. Keep the same as the sale in Payhip
  freeUntil: '2026-12-23T23:59:59+05:30',   // every download is free, with no code, until this moment (India time). The page goes back to the price by itself
  counter: 'https://script.google.com/macros/s/AKfycbyw4ATJHcMDaSXDABubn3lHyHdhJh9VyMfdabapF2R1Eag-VMIgv1Cyr7a7zEaLVybY/exec'   // keeps one shared download count per code
};
// -------------------------------------------------
const $ = id => document.getElementById(id), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const SAMPLE = { name: 'Harbour Bakes', offer: '20% off all January', contact: 'harbourbakes.example' };
const S = Object.assign({ tpl: 'glass', size: 'tall', ...SAMPLE, headline: null, message: null, color: null, music: null, plate: true }, store.get('ringin.draft', {}));
let logoImg = null, photoImg = null;
// Designs show from their own date. Christmas ones move to the end of the list once Christmas is over.
const now = new Date(), day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-'), xmasOver = !(day.slice(5) >= '11-15' && day.slice(5) <= '12-26');
const onSale = day <= SHOP.saleEnds, PRICE = onSale ? SHOP.sale : SHOP.price;
document.querySelectorAll('[data-now]').forEach(e => e.textContent = PRICE); if (!onSale) document.querySelectorAll('[data-was],[data-deal]').forEach(e => e.remove());
const isNew = x => { const d = x.added || x.from; return d && day >= d && (new Date(day) - new Date(d)) / 864e5 < 21; };
const LIVE = TEMPLATES.filter(x => !x.from || day >= x.from).sort((a, b) => xmasOver * ((a.kind === 'Christmas') - (b.kind === 'Christmas')) || (b.from || '').localeCompare(a.from || ''));
const T = () => LIVE.find(x => x.id === S.tpl) || LIVE[0];
const data = (x = T()) => ({ name: S.name.trim(), headline: (S.headline ?? x.headline).trim(), message: (S.message ?? x.message).trim(), offer: S.offer.trim(), contact: S.contact.trim(), color: S.color || x.color, logo: logoImg, photo: photoImg, plate: S.plate });
const musicOf = () => S.music || T().music, SIZES = { tall: [1080, 1920], square: [1080, 1080], standard: [1440, 1080], wide: [1920, 1080] }, dims = () => SIZES[S.size] || SIZES.tall;

// Preview
const cv = $('stage'), cx = cv.getContext('2d');
let time = 0, playing = !still, last = 0;
function mark(c, w, h) { c.save(); c.globalAlpha = .34; c.fillStyle = '#fff'; c.strokeStyle = '#000'; c.lineWidth = 2; c.font = '800 74px Gabarito, sans-serif'; c.textAlign = 'center'; c.translate(w / 2, h / 2); c.rotate(-.42); for (let y = -1200; y <= 1200; y += 300) for (let x = -1400; x <= 1400; x += 700) { const xx = x + (y / 300 % 2) * 180; c.strokeText('PREVIEW', xx, y); c.fillText('PREVIEW', xx, y); } c.restore(); }
function paint() { const [w, h] = dims(); if (cv.width !== w / 2 || cv.height !== h / 2) { cv.width = w / 2; cv.height = h / 2; } cv.classList.toggle('sq', w === h); document.querySelector('.tool').classList.toggle('land', w > h); cx.save(); cx.scale(.5, .5); T().draw(cx, w, h, time, data()); mark(cx, w, h); cx.restore(); if (document.activeElement !== $('seek') || playing) $('seek').value = time; }
let stageSeen = false; new IntersectionObserver(e => stageSeen = e[e.length - 1].isIntersecting).observe(cv);   // no drawing while the player is off screen
function loop(now) { if (playing && !$('make').open) { time += Math.min(.1, (now - last) / 1000); if (time >= DUR) { time = 0; if (snd.on) startSound(); } if (stageSeen) paint(); } last = now; requestAnimationFrame(loop); }
const snd = { on: false, ac: null, src: null };
function stopSound() { try { snd.src?.stop(); } catch {} snd.src = null; }
async function startSound() { stopSound(); if (!snd.on || !playing) return; const kind = musicOf(), buf = await makeMusic(kind); if (!buf || !snd.on || !playing || kind !== musicOf()) return; stopSound(); snd.src = snd.ac.createBufferSource(); snd.src.buffer = buf; snd.src.connect(snd.ac.destination); snd.src.start(0, Math.min(time, DUR - .1)); }
function setPlay(v) { playing = v; $('play').textContent = v ? 'Pause' : 'Play'; v ? startSound() : stopSound(); }
$('play').onclick = cv.onclick = () => setPlay(!playing);
$('seek').oninput = e => { setPlay(false); time = +e.target.value; paint(); };
$('sound').onclick = () => { snd.on = !snd.on; $('sound').textContent = snd.on ? 'Mute' : 'Unmute'; if (snd.on) { snd.ac ||= new AudioContext(); snd.ac.resume(); if (!playing) setPlay(true); else startSound(); } else stopSound(); };

// Editor
$('templates').innerHTML = LIVE.map(x => `<button data-t="${x.id}">${isNew(x) ? '<i>New</i>' : ''}<canvas width="162" height="288"></canvas><span>${x.name}<small>${x.kind}</small></span></button>`).join('');
$('count').textContent = `${LIVE.length} designs`;
function thumbs(only) { (only ? [only] : document.querySelectorAll('#templates button')).forEach(b => { const x = TEMPLATES.find(q => q.id === b.dataset.t), c = b.querySelector('canvas').getContext('2d'); c.save(); c.scale(.15, .15); x.draw(c, 1080, 1920, x.still, data(x)); c.restore(); }); }

let tt; const later = () => { clearTimeout(tt); tt = setTimeout(thumbs, 250); };
function sync(fields) {
  const d = T(); document.querySelectorAll('#templates button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === d.id));
  if (fields) { $('f-name').value = S.name; $('f-headline').value = S.headline ?? d.headline; $('f-message').value = S.message ?? d.message; $('f-offer').value = S.offer; $('f-contact').value = S.contact; $('f-plate').checked = S.plate; }
  $('f-color').value = S.color || d.color; $('colorReset').hidden = !S.color; $('photoField').hidden = !d.photo;
  $('size').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.size)); $('music').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === musicOf()));
  $('sample').hidden = S.name !== SAMPLE.name && S.contact !== SAMPLE.contact; store.set('ringin.draft', S); if (!playing) paint();
}
$('shapes').innerHTML = [['tall', 'Tall 9:16', 'Reels and Stories'], ['square', 'Square 1:1', 'Feed posts'], ['standard', 'Standard 4:3', 'Projectors'], ['wide', 'Wide 16:9', 'YouTube and TV']].map(([v, n, u]) => { const [w, h] = SIZES[v]; return `<button data-v="${v}" style="--r:${w / h}"><canvas width="${w * .4}" height="${h * .4}"></canvas><b>${n}</b><small>${u}</small></button>`; }).join('');
$('shapes').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.size = b.dataset.v; sync(); paint(); $('maker').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }); };
// Shuffle: a random design in a random matching colour. Words, logo and shape stay as they are.
let before = null, spinning = 0;
function show(id, color) { S.tpl = id; S.color = color; S.music = null; time = still ? T().still : 0; sync(true); const b = document.querySelector(`#templates [data-t="${id}"]`), box = $('templates'); if (box.scrollWidth > box.clientWidth) box.scrollTo({ left: b.offsetLeft - box.clientWidth / 2 + b.clientWidth / 2, behavior: still ? 'auto' : 'smooth' }); startSound(); }
$('shuffle').onclick = () => {
  if (spinning) return; before = { tpl: T().id, color: S.color }; const pool = LIVE.filter(x => x.id !== T().id), x = pool[Math.floor(Math.random() * pool.length)], cs = x.colors || [x.color], col = cs[Math.floor(Math.random() * cs.length)], end = () => { spinning = 0; $('unshuffle').hidden = false; show(x.id, col === x.color ? null : col); thumbs(); };
  if (still) return end(); let n = 0; spinning = setInterval(() => { document.querySelectorAll('#templates button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === pool[(n * 3) % pool.length].id)); if (++n > 7) { clearInterval(spinning); end(); } }, 80);
};
$('unshuffle').onclick = () => { if (!before) return; show(before.tpl, before.color); thumbs(); $('unshuffle').hidden = true; };
$('templates').onclick = e => { const b = e.target.closest('button'); if (!b) return; S.tpl = b.dataset.t; time = still ? T().still : 0; sync(true); startSound(); };
for (const k of ['name', 'headline', 'message', 'offer', 'contact']) $('f-' + k).oninput = e => { S[k] = e.target.value; if (!playing || k === 'headline' || k === 'message') { if (time > 7 || time < 4.5) { time = T().still; } } else if (time < 11.5) time = 11.5; sync(); later(); };
$('f-color').oninput = e => { S.color = e.target.value; sync(); later(); }; $('colorReset').onclick = () => { S.color = null; sync(); thumbs(); };
$('f-plate').onchange = e => { S.plate = e.target.checked; sync(); thumbs(); };
$('size').onclick = e => { const v = e.target.dataset.v; if (v) { S.size = v; sync(); paint(); } };
$('music').onclick = e => { const v = e.target.dataset.v; if (v) { S.music = v; sync(); startSound(); } };
async function readImage(file, max) {
  const url = URL.createObjectURL(file), im = new Image(); im.src = url;
  try { await im.decode(); } catch { URL.revokeObjectURL(url); return null; }
  const w = im.naturalWidth || 800, h = im.naturalHeight || 800, k = Math.min(file.type.includes('svg') ? max / Math.max(w, h) : 1, max / Math.max(w, h)), c = document.createElement('canvas'); c.width = Math.max(1, w * k); c.height = Math.max(1, h * k); const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(url); return c;
}
const pick = (id, max, set, word) => {
  $('f-' + id).onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const c = await readImage(f, max); $(id + 'Name').textContent = c ? 'Change ' + word : "Couldn't open that. Try a PNG or JPG"; if (!c) return; set(c); $(id + 'Clear').hidden = false; time = id === 'logo' ? 12 : 5; thumbs(); paint(); };
  $(id + 'Clear').onclick = () => { set(null); $(id + 'Name').textContent = 'Add ' + word; $(id + 'Clear').hidden = true; thumbs(); paint(); };
};
pick('logo', 1000, c => logoImg = c, 'logo'); pick('photo', 2000, c => photoImg = c, 'photo');

// Free days: until SHOP.freeUntil nobody needs a code. The time comes from the web server, so changing the clock on a device makes no difference.
// Text with data-free in index.html shows only while it is free: {t} is the end in the visitor's own time, {p} is the usual price
let ahead = 0, freeShown = false; const freeEnd = Date.parse(SHOP.freeUntil), free = () => freeEnd > Date.now() + ahead;
const setClock = () => fetch('./?t=' + Date.now(), { method: 'HEAD', cache: 'no-store', signal: AbortSignal.timeout(6000) }).then(r => { const d = Date.parse(r.headers.get('date')); if (d) ahead = d - Date.now(); }).catch(() => {});
const freeTill = () => { const e = new Date(freeEnd); return e.toLocaleString('en', { weekday: e.toDateString() === new Date().toDateString() ? undefined : 'long', hour: 'numeric', minute: '2-digit' }).replace(/\s(?=[AP]M)/, '\u00a0'); };
function showFree() {
  const on = free(); if (on === freeShown) return; freeShown = on;
  document.querySelectorAll('[data-free]').forEach(e => { e.usual ??= [...e.childNodes]; e.replaceChildren(...(on ? [e.dataset.free.replace('{t}', freeTill()).replace('{p}', PRICE)] : e.usual)); });
  $('paypal').hidden = on || !/^https:/.test(SHOP.checkout); showCredit();
}

// Codes: each one gives 5 downloads in total. The count is kept online, so it is the same in every browser
let wallet = store.get('ringin.wallet', {});
const left = () => Object.values(wallet).reduce((s, n) => s + n, 0);
const keep = (code, n) => { wallet[code] = n; store.set('ringin.wallet', wallet); showCredit(); };
function showCredit() { const n = left(), any = Object.keys(wallet).length; $('credit').textContent = free() ? 'Free until ' + freeTill() : n ? `${n} ${n === 1 ? 'download' : 'downloads'} left` : any ? 'All downloads used' : '5 videos for ' + PRICE; }
async function ask(op, code, id) {
  for (let i = 0; ; i++) try {
    const r = await fetch(SHOP.counter, { method: 'POST', body: JSON.stringify({ op, code, id }), signal: AbortSignal.timeout(20000) }), a = await r.json(); if (a.why === 'busy') throw new Error('busy');
    if (a.ok) keep(code, a.left); else if (a.why === 'empty') keep(code, 0); return a;
  } catch { if (i === 2) throw new Error('offline'); await new Promise(r => setTimeout(r, 900 * (i + 1))); }
}
const refresh = () => Promise.all(Object.keys(wallet).map(c => ask('check', c)));
function openPay() { stopSound(); $('codeErr').textContent = ''; $('pay').showModal(); }
$('openCode').onclick = openPay; $('buy').onclick = () => free() ? $('maker').scrollIntoView({ behavior: still ? 'auto' : 'smooth' }) : openPay(); document.querySelector('[data-close]').onclick = () => $('pay').close(); $('pay').onclose = startSound;
if (/^https:\/\//.test(SHOP.checkout)) $('paypal').href = SHOP.checkout; else { $('paypal').hidden = true; $('noPay').hidden = false; }
if (SHOP.email) { const a = document.createElement('a'); a.href = 'mailto:' + SHOP.email; a.textContent = SHOP.email; $('contactLine').append('Questions? ', a); }
$('codeForm').onsubmit = async e => {
  e.preventDefault(); const raw = $('code').value.toUpperCase().replace(/[^A-Z0-9]/g, ''), key = raw.replace(/^(..)(....)(....)(....)$/, '$1-$2-$3-$4'), btn = e.submitter || $('codeForm').querySelector('button');
  if (btn.disabled) return; const label = btn.textContent, say = m => $('codeErr').textContent = m; say(''); btn.disabled = true; btn.textContent = 'Checking your code';
  try {
    const a = await ask('check', key);
    if (!a.ok) say("That code isn't right. Check it against the one we sent you."); else if (!a.left) say('All 5 downloads on this code have been used.'); else { $('code').value = ''; $('pay').close(); if (!window.Mediabunny) script('lib/mediabunny.js').catch(() => {}); }
  } catch { say("We couldn't check your code. Check your internet connection and try again."); } finally { btn.disabled = false; btn.textContent = label; }
};

// MP4 export, done in the visitor's own browser
const script = src => new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => no(new Error('load')); document.head.append(s); });
let cancelled = false, file = null, saver = null;
window.claude?.use?.('downloads').then(d => saver = d);
async function render(progress) {
  if (!window.Mediabunny) await script('lib/mediabunny.js'); const M = window.Mediabunny, [w, h] = dims(), bitrate = 7e6;
  await Promise.all(['Shrikhand', '"DM Serif Display"', 'Anton', '700 40px Gabarito', '600 40px Outfit'].map(f => document.fonts.load(f.includes('px') ? f : `40px ${f}`)));
  await loadArt(true); let k = 1; if (!await M.canEncodeVideo('avc', { width: w, height: h, bitrate })) { k = 2 / 3; if (!await M.canEncodeVideo('avc', { width: w * k, height: h * k, bitrate })) throw new Error('unsupported'); }
  const music = await makeMusic(musicOf()); if (music && !await M.canEncodeAudio('aac', { numberOfChannels: 2, sampleRate: 44100, bitrate: 160000 })) { await script('lib/aac-encoder.js'); window.MediabunnyAacEncoder.registerAacEncoder(); }
  const c = document.createElement('canvas'); c.width = w * k; c.height = h * k; const g = c.getContext('2d', { alpha: false }), d = data(), tpl = T(), target = new M.BufferTarget(), out = new M.Output({ format: new M.Mp4OutputFormat({ fastStart: 'in-memory' }), target });
  const v = new M.CanvasSource(c, { codec: 'avc', bitrate, keyFrameInterval: 2 }); out.addVideoTrack(v, { frameRate: FPS }); let a; if (music) { a = new M.AudioBufferSource({ codec: 'aac', bitrate: 160000 }); out.addAudioTrack(a); }
  await out.start(); if (a) { await a.add(music); a.close(); }
  for (let i = 0, n = DUR * FPS; i < n; i++) { if (cancelled) { await out.cancel(); return null; } g.save(); g.scale(k, k); tpl.draw(g, w, h, i / FPS, d); g.restore(); await v.add(i / FPS, 1 / FPS); if (i % 6 === 0) { progress(i / n); await new Promise(r => setTimeout(r)); } }
  v.close(); await out.finalize(); return new Blob([target.buffer], { type: 'video/mp4' });
}
async function save() {
  if (!file) return; if (saver) { try { await saver.save({ filename: file.name, data: file.blob }); } catch { $('makeMsg').textContent = 'The file was not saved. Press Save video to try again.'; } return; }
  const a = document.createElement('a'); a.href = file.url; a.download = file.name; document.body.append(a); a.click(); a.remove();
}
$('save').onclick = save;
$('download').onclick = async () => {
  if (!free() && !left()) return openPay(); stopSound(); cancelled = false; $('makeT').textContent = 'Making your video'; $('makeMsg').textContent = 'Keep this page open.'; $('makeClose').textContent = 'Cancel'; $('bar').hidden = false; $('bar').value = 0; $('save').hidden = $('result').hidden = true; $('make').showModal();
  try {
    if (free()) await setClock(); const gift = free(); if (cancelled) return;
    if (!gift) { showFree(); if (!left()) { $('make').close(); setTimeout(openPay, 60); return; } await refresh(); if (cancelled) return; if (!left()) throw new Error('empty'); }
    const blob = await render(p => $('bar').value = p); if (!blob) return;
    // The video is counted online before it is shown. The id stops a retry from being counted twice.
    const id = crypto.randomUUID(); let paid = gift; if (!gift) { $('makeMsg').textContent = 'Nearly done.'; $('makeClose').hidden = true; }
    if (!gift) for (const c of Object.keys(wallet).filter(c => wallet[c] > 0)) if ((await ask('use', c, id)).ok) { paid = true; break; }
    if (!paid) throw new Error('empty');
    if (file) URL.revokeObjectURL(file.url); file = { blob, url: URL.createObjectURL(blob), name: `${(S.name || 'video').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'video'}-${S.tpl}-${S.size}.mp4` };
    $('bar').hidden = true; $('makeT').textContent = 'Your video is ready'; $('makeMsg').textContent = !gift ? `Save it now. ${left()} left on your code.` : free() ? `Save it now. You can make more, free until ${freeTill()}.` : 'Save it now.'; $('makeClose').textContent = 'Done'; $('result').src = file.url + '#t=' + T().still; $('result').hidden = $('save').hidden = false; $('save').focus();
  } catch (err) { console.error(err); $('bar').hidden = true; $('makeT').textContent = "That didn't work"; $('makeMsg').textContent = err.message === 'unsupported' ? "This browser can't make MP4 files. Open this page in Chrome, Edge or Safari. No download was used." : err.message === 'empty' ? 'All 5 downloads on this code have been used. If you shared your code, videos made by other people count too.' : err.message === 'offline' ? "We couldn't reach the download counter. Check your internet connection and try again." : 'The video could not be made. No download was used, so please try again.'; $('makeClose').textContent = 'Close'; } finally { $('makeClose').hidden = false; }
};
$('makeClose').onclick = () => $('make').close(); $('make').oncancel = e => { if ($('makeClose').hidden) e.preventDefault(); }; $('make').onclose = () => { cancelled = true; $('result').pause(); startSound(); };
if (typeof VideoEncoder === 'undefined') $('support').hidden = false; else VideoEncoder.isConfigSupported({ codec: 'avc1.42001f', width: 720, height: 1280, bitrate: 5e6, framerate: 30 }).then(r => $('support').hidden = r.supported, () => $('support').hidden = false);

if (still) { time = T().still; setPlay(false); } sync(true); showCredit(); if (freeEnd > Date.now() - 864e5 * 2 || free()) { showFree(); setClock().then(showFree); setInterval(showFree, 5000); }
// The first screen comes first. The rest is prepared once it has loaded, or sooner if the visitor scrolls, in small steps so the page never freezes
const idle = f => window.requestIdleCallback ? requestIdleCallback(f, { timeout: 800 }) : setTimeout(f, 40), steps = jobs => { const go = () => { const j = jobs.shift(); if (j) { j(); idle(go); } }; idle(go); };
const wake = [], whenNear = (el, f) => { let done; const run = () => { if (!done) { done = true; o.disconnect(); f(); } }, o = new IntersectionObserver(e => e.some(x => x.isIntersecting) && run(), { rootMargin: '500px' }); o.observe(el); wake.push(run); };
if (document.readyState === 'complete') setTimeout(() => wake.forEach(f => f()), 300); else addEventListener('load', () => setTimeout(() => wake.forEach(f => f()), 300));
whenNear($('maker'), async () => { refresh().catch(() => {}); await Promise.all([loadArt(), ...['40px Shrikhand', '40px "DM Serif Display"', '40px Anton', '40px Gabarito', '600 40px Outfit'].map(f => document.fonts.load(f).catch(() => {}))]); steps([paint, ...[...document.querySelectorAll('#templates button')].map(b => () => thumbs(b))]); }); requestAnimationFrame(n => { last = n; loop(n); });

// The four shapes: each one plays a random design, then moves on to another. They use the sample shop, so nobody can record their own video clean
{
  const cards = [...document.querySelectorAll('#shapes button')].map(b => ({ c: b.querySelector('canvas'), size: SIZES[b.dataset.v], t: 0, x: null, swap: 0 }));
  const next = k => { const free = LIVE.filter(x => x !== k.x && !cards.some(o => o.x === x)); k.x = free[Math.floor(Math.random() * free.length)]; k.t = 1.5; };
  const draw = k => { const [w, h] = k.size, g = k.c.getContext('2d'), x = k.x; g.save(); g.scale(k.c.width / w, k.c.height / h); x.draw(g, w, h, k.t, { ...SAMPLE, headline: x.headline, message: x.message, color: x.color, logo: null, photo: null, plate: true }); g.restore(); };
  // Drawn only as large as they are shown, to stay light on phones
  const measure = () => cards.forEach(k => { const [w, h] = k.size, s = Math.min(.4, k.c.clientWidth * Math.min(devicePixelRatio || 1, 2) / w) || .4, W = Math.round(w * s), H = Math.round(h * s); if (k.c.width !== W) { k.c.width = W; k.c.height = H; if (k.x) draw(k); } });
  cards.forEach((k, i) => { next(k); k.t = still ? k.x.still : 1.5 + i * 2.5; }); whenNear($('shapes'), async () => { await loadArt(); steps([measure, ...cards.map(k => () => draw(k)), () => new ResizeObserver(measure).observe($('shapes'))]); });
  if (!still) {
    let on = false, was = 0, turn = 0; new IntersectionObserver(e => on = e[e.length - 1].isIntersecting).observe($('shapes'));
    const run = n => {
      requestAnimationFrame(run); const dt = Math.min(.1, (n - was) / 1000); was = n; if (!on || document.hidden || document.querySelector('dialog[open]')) return;
      turn ^= 1; cards.forEach((k, i) => { k.t += dt; if (k.swap) { if (n > k.swap) { next(k); k.swap = 0; draw(k); k.c.style.opacity = 1; } return; } if (k.t >= DUR - .4) { k.swap = n + 320; k.c.style.opacity = 0; return; } if (i % 2 === turn) draw(k); });
    }; requestAnimationFrame(run);
  }
}

// Glitter: each flake flashes as it catches the light, and moving the pointer or scrolling tilts that light
const spark = sparkle();
let tilt = 0, aim = 0; addEventListener('pointermove', e => { aim = e.clientX / innerWidth * 5 + e.clientY / innerHeight * 3; const g = e.target.closest?.('.glass'); if (g && e.pointerType === 'mouse') { const b = g.getBoundingClientRect(); g.style.setProperty('--x', e.clientX - b.left + 'px'); g.style.setProperty('--y', e.clientY - b.top + 'px'); } }, { passive: true });
const fields = [...document.querySelectorAll('.glitter')].map((el, k) => ({ el, c: el.getContext('2d'), seed: k * 97 + 5, on: false, f: [] }));
const fit = f => { const b = el => el.getBoundingClientRect(), { width: w, height: h } = b(f.el), d = Math.min(devicePixelRatio || 1, 1.5), q = rng(f.seed), n = Math.min(260, Math.round(w * h / +f.el.dataset.per)); f.el.width = w * d; f.el.height = h * d; f.d = d; f.w = w; f.h = h; f.f = Array.from({ length: n }, () => ({ x: q() * w, y: q() * h, s: 7 + q() ** 3 * 34, p: q() * TAU, v: .5 + q() * 1.1, k: .6 + q() * 1.6 })); shine(f, 0); };
function shine(f, t) { const c = f.c; c.setTransform(f.d, 0, 0, f.d, 0, 0); c.clearRect(0, 0, f.w, f.h); c.globalCompositeOperation = 'lighter'; for (const q of f.f) { const a = Math.max(0, Math.sin(q.p + t * q.v + (tilt + scrollY * .006) * q.k)) ** 9; if (a < .02) continue; c.globalAlpha = a; const s = q.s * (.6 + a * .5); c.drawImage(spark, q.x - s / 2, q.y - s / 2, s, s); } }
const seen = new IntersectionObserver(es => es.forEach(e => fields.find(f => f.el === e.target).on = e.isIntersecting)); fields.forEach(f => { seen.observe(f.el); new ResizeObserver(() => fit(f)).observe(f.el); });
let lastShine = 0; const glint = n => { if (n - lastShine > 32 && !$('make').open && !document.hidden) { lastShine = n; tilt += (aim - tilt) * .06; fields.forEach(f => f.on && shine(f, n / 1000)); } requestAnimationFrame(glint); }; if (!still) requestAnimationFrame(glint);
// Fine glitter dust for the page background, drawn once
wake.push(() => idle(() => { const c = document.createElement('canvas'); c.width = c.height = 700; const g = c.getContext('2d'), q = rng(41); for (let i = 0; i < 620; i++) { g.save(); g.translate(q() * 700, q() * 700); g.rotate(q() * 6); g.globalAlpha = .1 + q() ** 3 * .75; g.fillStyle = ['#ffd9bd', '#ffb0bf', '#fff'][i % 3]; const s = .6 + q() ** 4 * 2.2; g.scale(1, .5 + q() * .5); g.beginPath(); for (let k = 0; k < 6; k++) g.lineTo(Math.cos(k * TAU / 6) * s, Math.sin(k * TAU / 6) * s); g.fill(); g.restore(); } c.toBlob(b => document.documentElement.style.setProperty('--dust', `url(${URL.createObjectURL(b)})`)); }));
}
