'use strict';

/* ---------- Helpers ---------- */
const $ = s => document.querySelector(s);
const pad = n => String(Math.floor(n)).padStart(2, '0');
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };

// el('button', { onclick }, 'Start') builds an element. Text is always inserted safely.
function el(tag, props = {}, ...kids) {
  const node = Object.assign(document.createElement(tag), props);
  node.append(...kids.flat());
  return node;
}
const button = (text, onclick, className = '') => el('button', { type: 'button', onclick, className }, text);
const hms = (ms, round = Math.floor) => {
  const s = Math.max(0, round(ms / 1000));
  return `${pad(s / 3600)}:${pad(s / 60 % 60)}:${pad(s % 60)}`;
};

/* ---------- Settings ---------- */
//              bg         card       text       sub        accent
const THEMES = {
  original:  ['#0b0c10', '#15171e', '#f5f6fa', '#8e93a4', '#0a84ff'],
  amoled:    ['#000000', '#101216', '#eef1f6', '#7d8494', '#8fb4ff'],
  serika:    ['#323437', '#2c2e31', '#d1d0c5', '#646669', '#e2b714'],
  dracula:   ['#282a36', '#343746', '#f8f8f2', '#6272a4', '#bd93f9'],
  nord:      ['#242933', '#2e3440', '#d8dee9', '#6d7a96', '#88c0d0'],
  matrix:    ['#000000', '#07140a', '#38ff6a', '#1c8a3a', '#b6ffc8'],
  sakura:    ['#2b2029', '#3a2b37', '#ffe4f0', '#a9819a', '#ff8fbf'],
  ocean:     ['#04121f', '#0a2236', '#d8f1ff', '#5f88a6', '#2ee6d6'],
  lava:      ['#140806', '#24100c', '#ffe9df', '#a06a5c', '#ff5a2c'],
  paper:     ['#f4f4f1', '#e6e6e1', '#1d1d1f', '#6b6b70', '#2457d6'],
};
const FONTS = {
  'SF Pro':         ['-apple-system, BlinkMacSystemFont, "Inter"', .62],
  'SF Rounded':     ['ui-rounded, "Nunito"', .62],
  'New York':       ['ui-serif, "New York", Georgia', .62],
  'Space Grotesk':  ['"Space Grotesk"', .65],
  'Rustic':         ['"IM Fell English"', .62],
  'Vintage':        ['"Playfair Display"', .65],
  'Western':        ['"Rye"', .8],
  'Typewriter':     ['"Special Elite"', .65],
  'Futuristic':     ['"Orbitron"', .8],
  'JetBrains Mono': ['"JetBrains Mono", monospace', .62],
  'Fira Code':      ['"Fira Code", monospace', .62],
  'Pixel':          ['"VT323", monospace', .55],
};
const typeface = () => FONTS[S.typeface] ?? FONTS['SF Pro'];
const COLOURS = ['bg', 'card', 'text', 'sub', 'accent'];
const DEFAULTS = {
  ...Object.fromEntries(COLOURS.map((k, i) => [k, THEMES.original[i]])),
  typeface: 'SF Pro', weight: '700', scale: 1, spacing: 0, radius: 14, glow: 0, ring: 4,
  background: 'gradient', seconds: true, hour12: false, blink: false, titleTime: true, awake: true,
  sound: 'chime', volume: 0.5, focusMin: 25, breakMin: 5, longMin: 15, css: '',
};
// [key, label, type, options or [min, max, step]]
const FIELDS = {
  Colours: COLOURS.map(k => [k, { bg: 'Background', card: 'Buttons', text: 'Text', sub: 'Secondary', accent: 'Accent' }[k], 'color']),
  Type: [
    ['weight', 'Weight', 'select', ['200', '400', '700']],
    ['scale', 'Clock size', 'range', [0.4, 1.4, 0.05]],
    ['spacing', 'Letter spacing', 'range', [-0.08, 0.2, 0.01]],
  ],
  Style: [
    ['background', 'Background', 'select', ['plain', 'gradient', 'dots']],
    ['radius', 'Roundness', 'range', [0, 30, 1]],
    ['glow', 'Glow', 'range', [0, 40, 1]],
    ['ring', 'Line thickness', 'range', [1, 10, 1]],
  ],
  Behaviour: [
    ['seconds', 'Show seconds', 'checkbox'], ['hour12', '12 hour clock', 'checkbox'],
    ['blink', 'Blinking colons', 'checkbox'], ['titleTime', 'Time in tab title', 'checkbox'],
    ['awake', 'Keep screen awake', 'checkbox'],
    ['sound', 'Alarm sound', 'select', ['chime', 'beep', 'bell', 'digital', 'off']],
    ['volume', 'Volume', 'range', [0, 1, 0.05]],
    ['focusMin', 'Focus minutes', 'number'], ['breakMin', 'Break minutes', 'number'], ['longMin', 'Long break minutes', 'number'],
  ],
};

// Only accept known settings of the right type (saved data or imported text)
const clean = data => Object.fromEntries(Object.entries(DEFAULTS).map(([k, v]) => [k, typeof data?.[k] === typeof v ? data[k] : v]));
let S = clean(read('sc.settings'));

function applySettings() {
  const root = document.documentElement.style;
  [...COLOURS, 'weight', 'scale'].forEach(k => root.setProperty('--' + k, S[k]));
  root.setProperty('--font', typeface()[0]);
  root.setProperty('--spacing', S.spacing + 'em');
  root.setProperty('--radius', S.radius + 'px');
  root.setProperty('--glow', S.glow + 'px');
  root.setProperty('--ring', S.ring);
  document.body.classList.remove('plain', 'gradient', 'dots');
  document.body.classList.add(S.background);
  $('#userCss').textContent = S.css;
  $('meta[name=theme-color]').content = S.bg;
  write('sc.settings', S);
}
function set(changes, redraw = true) {
  Object.assign(S, changes);
  if (!T.pomodoro.end && ['focusMin', 'breakMin', 'longMin'].some(k => k in changes)) { setPhase(T.pomodoro.phase); save(); }
  applySettings(); render(true); keepAwake();
  if (view === 'settings' && redraw) showSettings();
}
const useTheme = name => set(Object.fromEntries(COLOURS.map((k, i) => [k, THEMES[name][i]])));

/* ---------- Timers ---------- */
// Times are stored as timestamps, so they stay correct after sleep or reload.
const old = read('studyClock'); // previous version of this app
const fresh = {
  countdown: { dur: old?.totalDurationMs ?? 7200000, left: old?.remainingMs ?? 7200000, end: old?.countdownRunning ? old.countdownLastTick + old.remainingMs : null },
  stopwatch: { acc: old?.elapsedMs ?? 0, start: old?.stopwatchRunning ? old.stopwatchLastTick : null, laps: [] },
  pomodoro: { phase: 'focus', round: 1, left: 25 * 60000, end: null },
  log: {},
};
const T = { ...fresh, ...read('sc.timers', {}) };
const save = () => write('sc.timers', T);
const left = t => t.end ? Math.max(0, t.end - Date.now()) : t.left;
const elapsed = () => T.stopwatch.acc + (T.stopwatch.start ? Date.now() - T.stopwatch.start : 0);
const running = () => T.countdown.end || T.pomodoro.end || T.stopwatch.start;

const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const logStudy = ms => { T.log[dayKey()] = (T.log[dayKey()] ?? 0) + Math.max(0, ms); };

function toggleStopwatch() {
  const w = T.stopwatch;
  if (w.start) { logStudy(Date.now() - w.start); w.acc = elapsed(); w.start = null; }
  else w.start = Date.now();
}
function toggleTimer(t) {
  if (t.end) {
    if (t === T.pomodoro && t.phase === 'focus') logStudy(t.left - left(t));
    t.left = left(t); t.end = null;
  } else {
    if (!t.left) t.left = t.dur;
    t.end = Date.now() + t.left;
  }
}
const phaseMs = phase => Math.max(1, { focus: S.focusMin, break: S.breakMin, long: S.longMin }[phase]) * 60000;
function setPhase(phase, round = T.pomodoro.round) {
  T.pomodoro = { phase, round, left: phaseMs(phase), end: null };
}
function nextPhase() {
  const p = T.pomodoro;
  if (p.phase === 'focus') setPhase(p.round % 4 ? 'break' : 'long');
  else setPhase('focus', p.round + 1);
}
function checkFinished() {
  const c = T.countdown, p = T.pomodoro;
  if (c.end && !left(c)) { c.left = 0; c.end = null; alarm(); save(); }
  if (p.end && !left(p)) { if (p.phase === 'focus') logStudy(p.left); nextPhase(); alarm(); save(); }
}

/* ---------- Sound and screen ---------- */
let audio, wakeLock;
function unlockAudio() {
  try { audio ??= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch {}
}
function alarm() {
  // notes, waveform, gap between notes, note length
  const [notes, type, gap, length] = {
    chime: [[523, 659, 784], 'sine', .16, .5], beep: [[880, 880, 880, 880], 'sine', .3, .2],
    bell: [[988, 1976, 988], 'triangle', .5, 1.2], digital: [[1200, 900, 1200, 900, 1200], 'square', .14, .1],
    off: [[]],
  }[S.sound] ?? [[]];
  if (!notes.length || !S.volume) return;
  unlockAudio();
  if (!audio) return;
  notes.forEach((freq, i) => {
    const osc = audio.createOscillator(), gain = audio.createGain(), at = audio.currentTime + i * gap;
    osc.type = type; osc.frequency.value = freq;
    gain.gain.setValueAtTime(.001, at);
    gain.gain.exponentialRampToValueAtTime(S.volume * .5, at + .02);
    gain.gain.exponentialRampToValueAtTime(.001, at + length);
    osc.connect(gain).connect(audio.destination);
    osc.start(at); osc.stop(at + length);
  });
}
async function keepAwake() {
  try {
    if (S.awake && running() && !wakeLock) {
      wakeLock = await navigator.wakeLock.request('screen');
      wakeLock.onrelease = () => wakeLock = null;
    } else if ((!S.awake || !running()) && wakeLock) await wakeLock.release();
  } catch {}
}

/* ---------- Clocks ---------- */
const clockParts = (date, timeZone) => {
  const text = new Intl.DateTimeFormat('en-GB', {
    timeZone, hour: '2-digit', minute: '2-digit', second: S.seconds ? '2-digit' : undefined, hourCycle: S.hour12 ? 'h12' : 'h23',
  }).formatToParts(date);
  const get = type => text.find(p => p.type === type)?.value;
  return { time: ['hour', 'minute', 'second'].map(get).filter(Boolean).join(':'), period: get('dayPeriod')?.toUpperCase() ?? '' };
};
const longDate = d => d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' });
const shortTime = at => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: S.hour12 ? 'h12' : 'h23' });
const endsAt = t => 'Ends at ' + shortTime(t.end);

// What each view shows as { label, time, sub, progress }. Used by the screen, PiP and mini clock.
const READOUT = {
  clock: () => { const now = new Date(), c = clockParts(now); return { label: longDate(now), time: c.time, sub: c.period }; },
  countdown: () => {
    const c = T.countdown, ms = left(c);
    return { label: 'Countdown', time: hms(ms, Math.ceil), progress: ms / c.dur, sub: !ms ? "Time's up" : c.end ? endsAt(c) : ms < c.dur ? 'Paused' : 'Ready' };
  },
  stopwatch: () => ({ label: 'Stopwatch', time: hms(elapsed()), sub: T.stopwatch.start ? 'Running' : elapsed() ? 'Paused' : 'Ready' }),
  pomodoro: () => {
    const p = T.pomodoro, ms = left(p);
    const name = { focus: 'Focus', break: 'Short break', long: 'Long break' }[p.phase];
    return { label: `${name}, round ${p.round}`, time: hms(ms, Math.ceil).replace(/^00:/, ''), progress: ms / phaseMs(p.phase), sub: p.end ? endsAt(p) : 'Ready' };
  },
  day: () => {
    const now = new Date(), done = (now - new Date(now).setHours(0, 0, 0, 0)) / 86400000;
    const year = new Date(now.getFullYear(), 0, 1), next = new Date(now.getFullYear() + 1, 0, 1);
    return { label: 'Day progress', time: (done * 100).toFixed(2) + '%', progress: done, sub: `Year ${((now - year) / (next - year) * 100).toFixed(2)}%` };
  },
};

/* ---------- Views ---------- */
const VIEWS = { clock: 'Clock', analog: 'Analog', binary: 'Binary', countdown: 'Countdown', stopwatch: 'Stopwatch', pomodoro: 'Pomodoro', world: 'World', day: 'Day', stats: 'Stats', settings: 'Settings' };
let view = 'clock';
let cities = read('sc.cities', ['Asia/Ho_Chi_Minh', 'Europe/London', 'America/New_York', 'Asia/Tokyo']);

// Big digits that always fit the screen
function bigTime(text) {
  const width = Math.max(text.length, 5) * (typeface()[1] + S.spacing);
  return el('div', { className: 'time' + (S.blink ? ' blink' : ''), style: `font-size:calc(var(--scale) * min(${92 / width}vw, 40vh))` },
    text.split(':').flatMap((part, i) => i ? [el('i', {}, ':'), part] : [part]));
}
const bar = fraction => el('div', { className: 'bar' }, el('b', { style: `width:${Math.min(1, fraction) * 100}%` }));
const list = rows => el('ul', { className: 'list' }, rows);

const BELL = '<svg viewBox="0 0 24 24"><path d="M12 22a2.5 2.5 0 0 0 2.4-2h-4.8a2.5 2.5 0 0 0 2.4 2Zm7-6v-5a7 7 0 0 0-5.5-6.8V3.5a1.5 1.5 0 0 0-3 0v.7A7 7 0 0 0 5 11v5l-2 2v1h18v-1Z"/></svg>';
function dial(timer, r) {
  const remaining = left(timer);
  const ring = el('div', { className: 'dial' + (timer.end ? ' running' : '') });
  ring.innerHTML = `<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="46"/>${remaining ? `<circle class="arc" cx="50" cy="50" r="46" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - Math.min(1, r.progress) * 100}"/>` : ''}</svg>`;
  const end = el('div', { className: 'end' });
  end.innerHTML = remaining ? BELL : '';
  end.append(remaining ? shortTime(timer.end ?? Date.now() + remaining) : "Time's up");
  const size = Math.min(1, S.scale) * 78 / typeface()[1] / Math.max(r.time.length, 5);
  ring.append(el('div', { className: 'face' }, el('div', { className: 'time', style: `font-size:${size}cqw` }, r.time), end));
  return ring;
}

function analog() {
  const now = new Date();
  const s = now.getSeconds(), m = now.getMinutes() + s / 60, h = now.getHours() % 12 + m / 60;
  const hand = (deg, length, width, cls = '') => `<line class="${cls}" x1="50" y1="50" x2="50" y2="${50 - length}" stroke-width="${width}" transform="rotate(${deg} 50 50)"/>`;
  const ticks = [...Array(12)].map((_, i) => `<line x1="50" y1="6" x2="50" y2="10" stroke-width="1" transform="rotate(${i * 30} 50 50)"/>`).join('');
  const box = el('div');
  box.innerHTML = `<svg class="analog" viewBox="0 0 100 100"><circle cx="50" cy="50" r="47"/>${ticks}${hand(h * 30, 24, 3)}${hand(m * 6, 36, 2)}${S.seconds ? hand(s * 6, 40, .8, 'second') : ''}</svg>`;
  return [box.firstChild];
}
function binary() {
  const digits = clockParts(new Date()).time.replaceAll(':', '').split('');
  return [
    el('div', { className: 'binary' }, digits.map(d => el('div', {}, [1, 2, 4, 8].map(bit => el('span', { className: d & bit ? 'on' : '' }))))),
    el('div', { className: 'sub' }, 'Each column is one digit: 1, 2, 4, 8 from the bottom'),
  ];
}
function world() {
  return [list(cities.map(zone => {
    const c = clockParts(new Date(), zone);
    const date = new Date().toLocaleDateString('en-GB', { timeZone: zone, weekday: 'short', day: 'numeric', month: 'short' });
    return el('li', {},
      el('span', {}, zone.split('/').pop().replaceAll('_', ' '), el('div', { className: 'sub' }, date)),
      el('strong', {}, `${c.time} ${c.period}`));
  }))];
}
function stats() {
  const live = (T.stopwatch.start ? Date.now() - T.stopwatch.start : 0) +
    (T.pomodoro.end && T.pomodoro.phase === 'focus' ? T.pomodoro.left - left(T.pomodoro) : 0);
  const days = [...Array(7)].map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - 6 + i);
    return { name: d.toLocaleDateString('en-GB', { weekday: 'short' }), ms: (T.log[dayKey(d)] ?? 0) + (i === 6 ? live : 0) };
  });
  const max = Math.max(...days.map(d => d.ms), 3600000);
  return [
    el('div', { className: 'label' }, 'Studied today'), bigTime(hms(days[6].ms)),
    el('div', { className: 'chart' }, days.map(d => el('div', {}, el('span', {}, (d.ms / 3600000).toFixed(1) + 'h'), el('b', { style: `height:${d.ms / max * 80}%` }), el('span', {}, d.name)))),
    el('div', { className: 'sub' }, 'Counts stopwatch and Pomodoro focus time'),
  ];
}
function readout() {
  const r = READOUT[view]();
  const extra = view === 'stopwatch' && T.stopwatch.laps.length
    ? [list(T.stopwatch.laps.map((t, i) => el('li', {}, `Lap ${i + 1}`, el('span', { className: 'sub' }, '+' + hms(t - (T.stopwatch.laps[i - 1] ?? 0))), el('span', {}, hms(t)))).reverse())]
    : [];
  if (view === 'countdown' || view === 'pomodoro') return [el('div', { className: 'label' }, r.label), dial(T[view], r)];
  return [el('div', { className: 'label' }, r.label), bigTime(r.time), r.progress === undefined ? [] : bar(r.progress), el('div', { className: 'sub' }, r.sub ?? ''), extra].flat();
}

/* ---------- Controls ---------- */
function act(change) { return () => { unlockAudio(); change(); save(); keepAwake(); render(true); }; }

function setCountdown(ms) {
  if (!(ms > 0)) return;
  T.countdown = { dur: ms, left: ms, end: null };
}
function addTime(ms) {
  const c = T.countdown, next = Math.max(0, left(c) + ms);
  c.dur = Math.max(c.dur, next); c.left = next;
  if (c.end) c.end = Date.now() + next;
}
const START = { countdown: () => toggleTimer(T.countdown), stopwatch: toggleStopwatch, pomodoro: () => toggleTimer(T.pomodoro) };
const RESET = {
  countdown: () => setCountdown(T.countdown.dur),
  stopwatch: () => { if (T.stopwatch.start) toggleStopwatch(); T.stopwatch = { acc: 0, start: null, laps: [] }; },
  pomodoro: () => { if (T.pomodoro.end) toggleTimer(T.pomodoro); setPhase('focus', 1); },
};

function controls() {
  const items = [];
  if (view === 'settings') return [button('Commands', openCommands)];
  if (START[view]) {
    const active = view === 'stopwatch' ? T.stopwatch.start : T[view].end;
    items.push(button(active ? 'Pause' : 'Start', act(START[view]), 'main'), button('Reset', act(RESET[view])));
  }
  if (view === 'stopwatch') items.push(button('Lap', act(() => T.stopwatch.start && T.stopwatch.laps.push(elapsed()))));
  if (view === 'pomodoro') items.push(button('Skip', act(nextPhase)));
  if (view === 'countdown') {
    const inputs = ['Hours', 'Min', 'Sec'].map((name, i) => el('input', { id: 'in' + i, type: 'number', min: 0, inputMode: 'numeric', placeholder: name, ariaLabel: name }));
    const apply = () => setCountdown(inputs.reduce((ms, input, i) => ms + Math.max(0, +input.value) * [3600000, 60000, 1000][i], 0));
    inputs.forEach(input => input.onkeydown = e => e.key === 'Enter' && act(apply)());
    items.push(...inputs, button('Set', act(apply)),
      ...[['25m', 25], ['1h', 60], ['2h', 120], ['4h', 240]].map(([name, min]) => button(name, act(() => setCountdown(min * 60000)))),
      button('-5m', act(() => addTime(-300000))), button('+5m', act(() => addTime(300000))));
  }
  if (view === 'world') {
    const zones = Intl.supportedValuesOf?.('timeZone') ?? ['UTC', 'Asia/Ho_Chi_Minh', 'Europe/Paris', 'America/Los_Angeles', 'Australia/Sydney'];
    const menu = (title, options, change) => el('select', {
      ariaLabel: title,
      onchange: e => { change(e.target.value); write('sc.cities', cities); render(true); },
    }, new Option(title, ''), options.map(z => new Option(z.replaceAll('_', ' '), z)));
    items.push(menu('Add a city…', zones, z => { if (!cities.includes(z)) cities.push(z); }),
      menu('Remove a city…', cities, z => { cities = cities.filter(c => c !== z); }));
  }
  if (view === 'stats') items.push(button('Clear history', () => confirm('Delete study history?') && act(() => T.log = {})()));
  items.push(button('Full screen', fullScreen), button('PiP', openPip), button('Mini', toggleFloat), button('Commands', openCommands));
  return items;
}

/* ---------- Rendering ---------- */
let lastControls = '';
function render(force) {
  checkFinished();
  const special = { analog, binary, world, stats }[view];
  if (view !== 'settings') $('#stage').replaceChildren(...(special ?? readout)());

  // Rebuild buttons only when they change, so typing in inputs is not interrupted
  const state = [view, !!T.countdown.end, !!T.pomodoro.end, !!T.stopwatch.start].join();
  if (force === true || state !== lastControls) {
    const typed = [...document.querySelectorAll('#controls input')].map(i => i.value);
    $('#controls').replaceChildren(...controls());
    document.querySelectorAll('#controls input').forEach((input, i) => input.value = typed[i] ?? '');
    lastControls = state;
  }
  const r = (READOUT[view] ?? READOUT.clock)();
  document.title = S.titleTime ? `${r.time} · Study Clock` : 'Study Clock';
  drawFloat();
  drawPip(r);
}
function go(name) {
  view = VIEWS[name] ? name : 'clock';
  if (location.hash !== '#' + view) history.replaceState(null, '', '#' + view);
  $('#nav').replaceChildren(...Object.entries(VIEWS).map(([id, title]) => button(title, () => go(id), id === view ? 'on' : '')),
    button('Zen', () => setTimeout(() => document.body.classList.add('zen'))));
  render(true);
  if (view === 'settings') showSettings();
}

/* ---------- Full screen, PiP, floating mini clock ---------- */
function fullScreen() {
  const root = document.documentElement;
  const current = document.fullscreenElement ?? document.webkitFullscreenElement;
  const request = root.requestFullscreen ?? root.webkitRequestFullscreen;
  if (current) (document.exitFullscreen ?? document.webkitExitFullscreen).call(document);
  else if (request) request.call(root);
  else document.body.classList.add('zen');
}

const canvas = $('#pipCanvas'), ctx = canvas.getContext('2d'), video = $('#pipVideo');
let pipOn = false;
function drawPip(r) {
  if (!pipOn) return;
  ctx.fillStyle = S.bg; ctx.fillRect(0, 0, 960, 420);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = S.sub; ctx.font = `700 42px ${typeface()[0]}, sans-serif`;
  ctx.fillText(r.label, 480, 100, 900);
  ctx.fillStyle = S.accent; ctx.font = `700 160px ${typeface()[0]}, sans-serif`;
  ctx.fillText(r.time, 480, 260, 900);
}
async function openPip() {
  // Apple blocks system PiP in Home Screen web apps, so use the in-app mini clock there
  const blocked = navigator.standalone && !video.webkitSupportsPresentationMode?.('picture-in-picture');
  if (blocked || !canvas.captureStream) return toggleFloat(true);
  pipOn = true;
  render();
  try {
    video.srcObject ??= canvas.captureStream(4);
    await video.play();
    if (video.webkitSetPresentationMode) video.webkitSetPresentationMode('picture-in-picture');
    else await video.requestPictureInPicture();
  } catch { toggleFloat(true); }
}

let floating = null; // which view the mini clock shows
function toggleFloat(forceOn) {
  floating = forceOn !== true && floating ? null : (READOUT[view] ? view : 'clock');
  drawFloat();
}
function drawFloat() {
  $('#float').hidden = !floating;
  if (!floating) return;
  const r = READOUT[floating]();
  $('#float').replaceChildren(el('small', {}, r.label), el('div', { className: 'time' }, r.time));
}
$('#float').onpointerdown = e => {
  const box = $('#float'), start = box.getBoundingClientRect(), dx = e.clientX - start.left, dy = e.clientY - start.top;
  box.setPointerCapture(e.pointerId);
  box.onpointermove = m => Object.assign(box.style, {
    left: Math.max(0, Math.min(innerWidth - start.width, m.clientX - dx)) + 'px',
    top: Math.max(0, Math.min(innerHeight - start.height, m.clientY - dy)) + 'px',
    right: 'auto', bottom: 'auto',
  });
  box.onpointerup = () => box.onpointermove = null;
};

/* ---------- Customise and commands ---------- */
function showPanel(...content) {
  const panel = $('#panel');
  panel.replaceChildren(button('Close', () => panel.close()), ...content);
  if (!panel.open) panel.showModal();
}
function field([key, label, type, options]) {
  const input = type === 'select' ? el('select', {}, options.map(o => new Option(o, o))) : el('input', { type });
  if (type === 'range') [input.min, input.max, input.step] = options;
  if (type === 'checkbox') input.checked = S[key]; else input.value = S[key];
  input.oninput = () => set({ [key]: type === 'checkbox' ? input.checked : typeof DEFAULTS[key] === 'number' ? +input.value : input.value }, false);
  return el('label', {}, label, input);
}
function fontPicker() {
  return el('div', { className: 'chips fonts' }, Object.entries(FONTS).map(([name, [family]]) => {
    const choice = button('', () => set({ typeface: name }), name === S.typeface ? 'on' : '');
    choice.style.fontFamily = family;
    choice.append(el('strong', {}, '12:34'), el('span', {}, name));
    return choice;
  }));
}
function showSettings() {
  const css = el('textarea', { rows: 4, value: S.css, placeholder: '.time { color: hotpink; }', onchange: e => set({ css: e.target.value }, false) });
  const data = el('textarea', { rows: 3, placeholder: 'Settings text for export or import' });
  const load = () => {
    try { set(clean(JSON.parse(data.value))); }
    catch { data.value = 'That is not valid settings text.'; }
  };
  const top = $('#stage').scrollTop;
  $('#stage').replaceChildren(el('div', { className: 'settings' },
    el('h2', {}, 'Font'), fontPicker(),
    el('h2', {}, 'Themes'),
    el('div', { className: 'chips' }, Object.keys(THEMES).map(name => button(name, () => useTheme(name))), button('random', randomTheme)),
    Object.entries(FIELDS).flatMap(([title, fields]) => [el('h2', {}, title), ...fields.map(field)]),
    el('h2', {}, 'Custom CSS'), css,
    el('h2', {}, 'Export and import'), data,
    el('div', { className: 'chips' },
      button('Export', () => { data.value = JSON.stringify(S); data.select(); navigator.clipboard?.writeText(data.value).catch(() => {}); }),
      button('Import', load), button('Test alarm', () => { unlockAudio(); alarm(); }),
      button('Reset look', () => set({ ...DEFAULTS })))));
  $('#stage').scrollTop = top;
}
function randomTheme() {
  const hue = Math.random() * 360;
  const hex = (h, s, l) => '#' + [0, 8, 4].map(n => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
  }).join('');
  set({ bg: hex(hue, .3, .07), card: hex(hue, .25, .13), text: hex(hue, .3, .93), sub: hex(hue, .15, .58), accent: hex((hue + 150) % 360, .85, .65) });
}
function openCommands() {
  const commands = [
    ...Object.entries(VIEWS).map(([id, title]) => ['Go to ' + title, () => go(id)]),
    ...Object.keys(THEMES).map(name => ['Theme: ' + name, () => useTheme(name)]),
    ...Object.keys(FONTS).map(name => ['Font: ' + name, () => set({ typeface: name })]),
    ['Theme: random', randomTheme], ['Toggle seconds', () => set({ seconds: !S.seconds })],
    ['Toggle 12 hour clock', () => set({ hour12: !S.hour12 })], ['Zen mode', () => document.body.classList.add('zen')],
    ['Full screen', fullScreen], ['Mini clock', toggleFloat],
  ];
  const results = el('div', { className: 'chips' });
  const run = fn => { $('#panel').close(); fn(); };
  const matches = q => commands.filter(([name]) => name.toLowerCase().includes(q.toLowerCase()));
  const show = q => results.replaceChildren(...matches(q).map(([name, fn]) => button(name, () => run(fn))));
  const search = el('input', {
    className: 'wide', placeholder: 'Type a command…',
    oninput: () => show(search.value),
    onkeydown: e => { const first = matches(search.value)[0]; if (e.key === 'Enter' && first) run(first[1]); },
  });
  show('');
  showPanel(el('h2', {}, 'Commands'), search, results);
  search.focus();
}

/* ---------- Start ---------- */
document.addEventListener('keydown', e => {
  if ($('#panel').open || e.metaKey || e.ctrlKey || e.altKey || e.target.matches('input, select, textarea')) return;
  const key = e.key.toLowerCase(), number = Object.keys(VIEWS)[e.key - 1];
  if (e.key === 'Escape') { e.preventDefault(); document.body.classList.contains('zen') ? document.body.classList.remove('zen') : openCommands(); }
  else if (e.key === ' ' && START[view] && !e.target.matches('button')) { e.preventDefault(); act(START[view])(); }
  else if (key === 'r' && RESET[view]) act(RESET[view])();
  else if (key === 'f') fullScreen();
  else if (key === 'z') document.body.classList.toggle('zen');
  else if (number) go(number);
});
document.addEventListener('click', () => document.body.classList.remove('zen'));
document.addEventListener('visibilitychange', () => { if (!document.hidden) { render(); keepAwake(); } });
addEventListener('hashchange', () => go(location.hash.slice(1)));
navigator.serviceWorker?.register('sw.js').catch(() => {});

applySettings();
go(location.hash.slice(1));
keepAwake();
setInterval(render, 250);
