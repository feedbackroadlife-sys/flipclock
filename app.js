'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const pad = n => String(Math.floor(n)).padStart(2, '0');
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const icon = id => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('class', 'ic'); s.innerHTML = `<use href="#i-${id}"/>`; return s; };

/* ---------- languages ---------- */
const KEYS = 'clock,study,timer,stopwatch,countdown,alarm,work,short,long,start,pause,reset,hours,minutes,seconds,days,createCd,addAlarm,stop,snooze,delete,lap,save,cancel,settings,language,stats,flip,studyT,alarmT,timeUp,breakOver,focusDone,until,once,name,date,time'.split(',');
const L = {
  en: 'Clock|Study|Timer|Stopwatch|Countdown|Alarm|Work|Short Break|Long Break|Start|Pause|Reset|Hours|Minutes|Seconds|Days|Create a countdown timer|Add Alarm|Stop|Snooze 5 min|Delete|Lap|Save|Cancel|Settings|Language|Today: {n} completed · {m} min focused|Flip Clock|Study Timer|Alarm Clock|Time is up|Break is over|Focus session complete|until {d}|Once|Name|Date|Time',
  hi: 'घड़ी|पढ़ाई|टाइमर|स्टॉपवॉच|उलटी गिनती|अलार्म|काम|छोटा ब्रेक|लंबा ब्रेक|शुरू|रोकें|रीसेट|घंटे|मिनट|सेकंड|दिन|उलटी गिनती बनाएँ|अलार्म जोड़ें|बंद करें|5 मिनट बाद|हटाएँ|लैप|सहेजें|रद्द करें|सेटिंग|भाषा|आज: {n} पूरे · {m} मिनट फ़ोकस|फ़्लिप घड़ी|स्टडी टाइमर|अलार्म घड़ी|समय पूरा हुआ|ब्रेक खत्म|फ़ोकस सत्र पूरा|{d} तक|एक बार|नाम|तारीख|समय',
  es: 'Reloj|Estudio|Temporizador|Cronómetro|Cuenta atrás|Alarma|Trabajo|Descanso corto|Descanso largo|Iniciar|Pausa|Reiniciar|Horas|Minutos|Segundos|Días|Crear cuenta atrás|Añadir alarma|Parar|Posponer 5 min|Eliminar|Vuelta|Guardar|Cancelar|Ajustes|Idioma|Hoy: {n} completados · {m} min de enfoque|Reloj Flip|Temporizador de estudio|Despertador|Se acabó el tiempo|Fin del descanso|Sesión completada|hasta el {d}|Una vez|Nombre|Fecha|Hora',
  fr: 'Horloge|Étude|Minuteur|Chrono|Décompte|Alarme|Travail|Pause courte|Pause longue|Démarrer|Pause|Réinitialiser|Heures|Minutes|Secondes|Jours|Créer un décompte|Ajouter une alarme|Arrêter|Répéter 5 min|Supprimer|Tour|Enregistrer|Annuler|Réglages|Langue|Aujourd’hui : {n} terminées · {m} min de concentration|Horloge Flip|Minuteur d’étude|Réveil|Temps écoulé|Pause terminée|Session terminée|jusqu’au {d}|Une fois|Nom|Date|Heure'
};
const NAMES = { en: 'English', hi: 'हिन्दी', es: 'Español', fr: 'Français' };
const t = k => (L[S.lang] || L.en).split('|')[KEYS.indexOf(k)];

/* ---------- saved state ---------- */
const newYear = () => ({ name: "New Year's Day", at: new Date(new Date().getFullYear() + 1, 0, 1).getTime() });
const DEFAULTS = {
  view: 'clock', theme: 'dark', lang: 'en', h24: false, secs: true, sound: true, notify: true, keep: true, wake: false,
  mins: { work: 25, short: 5, long: 15 }, auto: false,
  study: { mode: 'work', left: 1500000, end: 0, cycle: 0, day: '', n: 0, m: 0 },
  timer: { set: 300, left: 300000, end: 0 },
  sw: { base: 0, from: 0, laps: [] },
  cds: [], cdi: 0, alarms: []
};
let S = structuredClone(DEFAULTS);
try { const o = JSON.parse(localStorage.getItem('flipclock') || '{}'); for (const k in o) S[k] = (o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) ? { ...S[k], ...o[k] } : o[k]; } catch {}
if (!S.cds.length) S.cds = [newYear()];
const save = () => { try { localStorage.setItem('flipclock', JSON.stringify(S)); } catch {} };

/* ---------- flip cards ---------- */
function Card(parent, flip = true, cls = '') {
  const c = el('div', { className: 'card ' + cls });
  const half = k => { const s = el('span'); c.append(el('div', { className: 'half ' + k }, s)); return s; };
  const top = half('top'), bot = half('bot'), ft = half('top flap'), fb = half('bot flap');
  let val = null, timer;
  parent.append(c);
  return {
    el: c,
    set(v) {
      v = String(v);
      if (v === val) return;
      const old = val; val = v;
      c.setAttribute('aria-label', v);
      clearTimeout(timer); c.classList.remove('go');
      if (!flip || old === null || document.hidden || !c.offsetParent) { top.textContent = bot.textContent = v; return; }
      top.textContent = fb.textContent = v; bot.textContent = ft.textContent = old;
      void c.offsetWidth; c.classList.add('go');
      timer = setTimeout(() => { bot.textContent = v; c.classList.remove('go'); }, 520);
    }
  };
}
const colon = p => p.append(el('div', { className: 'colon' }, el('i'), el('i')));
function row(id, n) { const p = $(id), out = []; for (let i = 0; i < n; i++) { if (i) colon(p); out.push(Card(p)); } return out; }

const pairs = $$('.clockpair').map(p => {
  const h = Card(p), m = Card(p);
  const label = (c, k) => { const s = el('small', { className: k }); c.el.append(s); return s; };
  return { h, m, date: label(h, 'tl'), ap: label(h, 'bl'), day: label(m, 'tr'), sec: label(m, 'br') };
});
const studyC = row('#studyCards', 2), timerC = row('#timerCards', 3), swC = row('#swCards', 3);
const swCs = Card($('#swCards'), false, 'cs');
const cdC = ['days', 'hours', 'minutes', 'seconds'].map(k => { const f = el('figure'); $('#cdCards').append(f); const c = Card(f); const cap = el('figcaption'); cap.dataset.t = k; f.append(cap); return c; });

/* ---------- sound, notifications, background ---------- */
let ac, keepNode, ringTimer, ringing = null, wakeLock, swReg;
function audio() { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ac ||= new A(); if (ac.state === 'suspended') ac.resume(); return ac; }
function beep() {
  const a = audio(); if (!a || !S.sound) return;
  [0, .22, .44].forEach(d => {
    const o = a.createOscillator(), g = a.createGain(), at = a.currentTime + d;
    o.frequency.value = 880; g.gain.setValueAtTime(.001, at); g.gain.exponentialRampToValueAtTime(.4, at + .02); g.gain.exponentialRampToValueAtTime(.001, at + .18);
    o.connect(g).connect(a.destination); o.start(at); o.stop(at + .2);
  });
}
/* A near-silent tone while something is pending makes the browser less likely to sleep the page. */
function keepAlive() {
  const need = S.keep && (S.timer.end || S.study.end || S.alarms.some(a => a.on));
  if (need && !keepNode && ac) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.frequency.value = 30; g.gain.value = .001; o.connect(g).connect(ac.destination); o.start(); keepNode = o;
  } else if (!need && keepNode) { keepNode.stop(); keepNode = null; }
}
async function wake() {
  try {
    if (S.wake && !document.hidden && !wakeLock) { wakeLock = await navigator.wakeLock?.request('screen'); wakeLock?.addEventListener('release', () => wakeLock = null); }
    else if (!S.wake && wakeLock) await wakeLock.release();
  } catch {}
}
function toast(msg) { const e = $('#toast'); e.textContent = msg; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, 3500); }
async function askNotify() {
  if (!('Notification' in window)) return 'unsupported';
  if (Notification.permission === 'default') { try { await Notification.requestPermission(); } catch {} }
  return Notification.permission;
}
async function notify(title, body) {
  if (!S.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
  const o = { body, icon: 'icons/icon-192.png', badge: 'icons/badge.png', tag: 'flipclock-' + title, renotify: true, requireInteraction: true, vibrate: [300, 150, 300] };
  try { if (swReg?.active) await swReg.showNotification(title, o); else new Notification(title, o); } catch {}
}
function ring(title, body, alarm) {
  stopRing();
  ringing = { title, body, alarm };
  $('#ringTitle').textContent = title; $('#ringBody').textContent = body;
  $('#ringSnooze').hidden = !alarm; $('#ring').hidden = false;
  let n = 0;
  const go = () => { beep(); navigator.vibrate?.([300, 150, 300]); if (++n > 40) clearInterval(ringTimer); };
  go(); ringTimer = setInterval(go, 1500);
  notify(title, body);
}
function stopRing() {
  clearInterval(ringTimer); ringing = null; $('#ring').hidden = true; navigator.vibrate?.(0);
  swReg?.getNotifications?.().then(l => l.forEach(n => n.close())).catch(() => {});
}
function snooze() { const a = ringing?.alarm; stopRing(); if (a) { a.on = true; a.next = Date.now() + 300000; save(); renderAlarms(); } }
$('#ringStop').onclick = stopRing; $('#ringSnooze').onclick = snooze;
function arm() { audio(); if (S.notify) askNotify(); setTimeout(keepAlive, 50); }

/* ---------- study (pomodoro) ---------- */
const dur = m => S.mins[m] * 60000;
function setMode(m) { Object.assign(S.study, { mode: m, left: dur(m), end: 0 }); save(); render(); }
function studyNext(done) {
  const s = S.study, was = s.mode; let next = 'work';
  if (was === 'work') {
    if (done) { s.n++; s.m += S.mins.work; }
    s.cycle++; next = s.cycle % 4 === 0 ? 'long' : 'short';
  }
  setMode(next);
  if (done) { ring(t(was === 'work' ? 'focusDone' : 'breakOver'), t(next)); if (S.auto) { s.end = Date.now() + s.left; save(); } }
}
$$('.seg button').forEach(b => b.onclick = () => setMode(b.dataset.mode));
function toggle(o) { if (o.end) { o.left = Math.max(0, o.end - Date.now()); o.end = 0; } else if (o.left > 0) { arm(); o.end = Date.now() + o.left; } save(); render(); keepAlive(); }
$('#sStart').onclick = () => toggle(S.study);
$('#sReset').onclick = () => setMode(S.study.mode);
$('#sSkip').onclick = () => studyNext(false);

/* ---------- timer ---------- */
const PRESETS = [15, 20, 30, 45, 60, 120, 180, 240, 300, 600, 900, 1200, 1500, 1800, 2700, 3600];
function setTimer(sec) { Object.assign(S.timer, { set: sec, left: sec * 1000, end: 0 }); save(); fillFields(); render(); }
function fillFields() { const s = S.timer.set; $('#fh').value = Math.floor(s / 3600); $('#fm').value = Math.floor(s / 60) % 60; $('#fs').value = s % 60; }
PRESETS.forEach(p => { const b = el('button', { textContent: p < 60 ? p + ' sec' : p / 60 + ' min', onclick: () => setTimer(p) }); b.dataset.s = p; $('#presets').append(b); });
$('#fields').onchange = () => {
  const v = (id, max) => Math.min(max, Math.max(0, parseInt($(id).value, 10) || 0));
  setTimer(v('#fh', 99) * 3600 + v('#fm', 59) * 60 + v('#fs', 59));
};
$('#tStart').onclick = () => { if (!S.timer.end && S.timer.left <= 0) S.timer.left = S.timer.set * 1000; toggle(S.timer); };
$('#tReset').onclick = () => setTimer(S.timer.set);

/* ---------- stopwatch ---------- */
const swTime = () => S.sw.base + (S.sw.from ? Date.now() - S.sw.from : 0);
const fmtSw = ms => `${pad(ms / 3600000)}:${pad(ms / 60000 % 60)}:${pad(ms / 1000 % 60)}.${pad(ms / 10 % 100)}`;
let raf = 0;
function drawSw() {
  const ms = swTime();
  [ms / 3600000 % 100, ms / 60000 % 60, ms / 1000 % 60].forEach((v, i) => swC[i].set(pad(v)));
  swCs.set(pad(ms / 10 % 100));
}
function swLoop() { drawSw(); raf = S.sw.from && S.view === 'stopwatch' && !document.hidden ? requestAnimationFrame(swLoop) : 0; }
$('#wStart').onclick = () => { if (S.sw.from) { S.sw.base = swTime(); S.sw.from = 0; } else S.sw.from = Date.now(); save(); render(); };
$('#wReset').onclick = () => { S.sw = { base: 0, from: 0, laps: [] }; save(); renderLaps(); render(); };
$('#wLap').onclick = () => { S.sw.laps.unshift(swTime()); save(); renderLaps(); };
function renderLaps() { const n = S.sw.laps.length; $('#laps').replaceChildren(...S.sw.laps.map((ms, i) => el('li', {}, el('span', { textContent: '#' + (n - i) }), el('span', { textContent: fmtSw(ms) })))); $('#laps').hidden = !n; }

/* ---------- dialogs ---------- */
const dlg = $('#dlg'), form = $('#dlgForm');
function field(label, props) { const i = el(props.options ? 'select' : 'input'); const { options, ...rest } = props; (options || []).forEach(([v, n]) => i.append(new Option(n, v))); Object.assign(i, rest); return [el('label', { className: 'f' }, el('span', { textContent: label }), i), i]; }
function openDlg(title, nodes, onSave, extra) {
  const actions = el('div', { className: 'actions' });
  if (extra) actions.append(extra);
  actions.append(el('button', { type: 'button', textContent: t('cancel'), onclick: () => dlg.close() }), el('button', { className: 'primary', textContent: t('save') }));
  form.replaceChildren(el('h3', { textContent: title }), ...nodes, actions);
  form.onsubmit = e => { e.preventDefault(); onSave(); save(); render(); dlg.close(); };
  dlg.showModal();
}

/* ---------- countdown ---------- */
function cdMove(d) { S.cdi = (S.cdi + d + S.cds.length) % S.cds.length; save(); render(); }
$('#cdPrev').onclick = () => cdMove(-1); $('#cdNext').onclick = () => cdMove(1);
$('#cdDel').onclick = () => { S.cds.splice(S.cdi, 1); if (!S.cds.length) S.cds = [newYear()]; S.cdi = 0; save(); render(); };
$('#cdAdd').onclick = () => {
  const [a, name] = field(t('name'), { type: 'text', required: true, maxLength: 60 });
  const [b, at] = field(t('date'), { type: 'datetime-local', required: true });
  openDlg(t('createCd'), [a, b], () => { S.cds.push({ name: name.value, at: new Date(at.value).getTime() }); S.cdi = S.cds.length - 1; arm(); });
};
let sx = null;
$('#v-countdown').addEventListener('touchstart', e => sx = e.touches[0].clientX, { passive: true });
$('#v-countdown').addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - sx; if (Math.abs(d) > 60 && S.cds.length > 1) cdMove(d < 0 ? 1 : -1); }, { passive: true });

/* ---------- alarms ---------- */
function nextTime(a, from = Date.now()) {
  const [h, m] = a.time.split(':').map(Number);
  for (let i = 0; i < 8; i++) {
    const d = new Date(from); d.setDate(d.getDate() + i); d.setHours(h, m, 0, 0);
    if (d.getTime() > from && (!a.days.length || a.days.includes(d.getDay()))) return d.getTime();
  }
}
const dayName = i => new Date(2023, 0, 1 + i).toLocaleDateString(S.lang, { weekday: 'short' });
const showTime = hm => { const [h, m] = hm.split(':').map(Number); return S.h24 ? hm : `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`; };
function renderAlarms() {
  $('#alarmList').replaceChildren(...S.alarms.map(a => {
    const info = [a.label, a.days.length ? a.days.map(dayName).join(' ') : t('once')].filter(Boolean).join(' · ');
    const edit = el('button', { className: 'edit', onclick: () => editAlarm(a) }, el('strong', { textContent: showTime(a.time) }), el('small', { textContent: info }));
    const sw = el('input', { type: 'checkbox', checked: a.on, ariaLabel: 'On', onchange: () => { a.on = sw.checked; if (a.on) { arm(); a.next = nextTime(a); } save(); keepAlive(); } });
    return el('li', {}, edit, sw);
  }));
}
function editAlarm(a) {
  const [f1, time] = field(t('time'), { type: 'time', required: true, value: a?.time || '07:00' });
  const [f2, label] = field(t('name'), { type: 'text', maxLength: 40, value: a?.label || '' });
  const days = el('div', { className: 'days' });
  const boxes = [0, 1, 2, 3, 4, 5, 6].map(i => { const c = el('input', { type: 'checkbox', checked: !!a?.days.includes(i), value: i }); days.append(el('label', {}, c, el('span', { textContent: dayName(i) }))); return c; });
  const del = a && el('button', { type: 'button', textContent: t('delete'), onclick: () => { S.alarms = S.alarms.filter(x => x !== a); save(); renderAlarms(); dlg.close(); } });
  openDlg(t('addAlarm'), [f1, f2, days], () => {
    const n = { time: time.value, label: label.value, days: boxes.filter(c => c.checked).map(c => +c.value), on: true };
    n.next = nextTime(n);
    if (a) Object.assign(a, n); else S.alarms.push(n);
    arm(); renderAlarms();
  }, del);
}
$('#aAdd').onclick = () => editAlarm();

/* ---------- main tick (all timing uses timestamps, so it stays accurate) ---------- */
function check() {
  const now = Date.now(), tm = S.timer, s = S.study;
  const today = new Date().toDateString(); if (s.day !== today) { s.day = today; s.n = s.m = 0; }
  if (tm.end && now >= tm.end) { tm.end = 0; tm.left = 0; save(); ring(t('timeUp'), t('timer')); keepAlive(); }
  if (s.end && now >= s.end) { studyNext(true); keepAlive(); }
  for (const a of S.alarms) if (a.on && a.next && now >= a.next) {
    const late = now - a.next;
    if (a.days.length) a.next = nextTime(a); else { a.on = false; }
    save(); renderAlarms();
    if (late < 600000) ring(t('alarm') + ' ' + showTime(a.time), a.label || t('alarmT'), a);
    else notify(t('alarm') + ' ' + showTime(a.time), 'Missed while the app was asleep');
  }
  for (const c of S.cds) if (!c.done && now >= c.at) { c.done = true; save(); if (now - c.at < 600000) ring(c.name, t('timeUp')); }
}
const secsLeft = o => Math.ceil(Math.max(0, o.end ? o.end - Date.now() : o.left) / 1000);
const hms = s => [s / 3600, s / 60 % 60, s % 60].map(pad);
function current() {
  if (S.timer.end) return hms(secsLeft(S.timer)).join(':');
  if (S.study.end) { const s = secsLeft(S.study); return `${pad(s / 60)}:${pad(s % 60)}`; }
  if (S.sw.from) return fmtSw(swTime()).slice(0, 8);
  const d = new Date(); return `${pad(S.h24 ? d.getHours() : d.getHours() % 12 || 12)}:${pad(d.getMinutes())}`;
}
function button(sel, running) { const b = $(sel), key = (running ? 'pause' : 'start') + S.lang; if (b.dataset.k === key) return; b.dataset.k = key; b.replaceChildren(icon(running ? 'pause' : 'play'), el('span', { textContent: t(running ? 'pause' : 'start') })); }
function render() {
  const d = new Date(), v = S.view;
  pairs.forEach(p => {
    p.h.set(pad(S.h24 ? d.getHours() : d.getHours() % 12 || 12)); p.m.set(pad(d.getMinutes()));
    p.date.textContent = d.toLocaleDateString(S.lang, { month: 'short', day: 'numeric' });
    p.day.textContent = d.toLocaleDateString(S.lang, { weekday: 'long' });
    p.ap.textContent = S.h24 ? '' : d.getHours() < 12 ? 'AM' : 'PM';
    p.sec.textContent = S.secs ? pad(d.getSeconds()) : '';
  });
  const s = S.study, sl = secsLeft(s);
  studyC[0].set(pad(sl / 60)); studyC[1].set(pad(sl % 60));
  $('#v-study').dataset.m = s.mode;
  $$('.seg button').forEach(b => b.classList.toggle('on', b.dataset.mode === s.mode));
  $('#studyBar').style.width = Math.min(100, Math.max(0, 100 - (s.end ? s.end - Date.now() : s.left) / dur(s.mode) * 100)) + '%';
  const pos = s.mode === 'long' ? 4 : s.mode === 'work' ? s.cycle % 4 : (s.cycle + 3) % 4;
  if ($('#studyDots').childElementCount !== 4) $('#studyDots').replaceChildren(el('i'), el('i'), el('i'), el('i'));
  [...$('#studyDots').children].forEach((x, i) => x.className = i === pos && s.mode === 'work' ? 'cur' : i < pos || (s.mode !== 'work' && i === pos) ? 'done' : '');
  $('#studyStats').textContent = t('stats').replace('{n}', s.n).replace('{m}', s.m);
  button('#sStart', s.end); $('#sReset').disabled = !s.end && s.left === dur(s.mode);

  const tm = S.timer;
  hms(secsLeft(tm)).forEach((x, i) => timerC[i].set(x));
  button('#tStart', tm.end); $('#tStart').disabled = !tm.set;
  $('#tReset').disabled = !tm.end && tm.left === tm.set * 1000;
  $$('#presets button').forEach(b => b.classList.toggle('on', +b.dataset.s === tm.set));
  $$('#fields input').forEach(i => i.disabled = !!tm.end);

  button('#wStart', S.sw.from); $('#wReset').disabled = !swTime(); $('#wLap').hidden = !S.sw.from;
  if (!raf) { drawSw(); if (S.sw.from && v === 'stopwatch') raf = requestAnimationFrame(swLoop); }

  const c = S.cds[S.cdi] || S.cds[0], left = Math.max(0, Math.ceil((c.at - Date.now()) / 1000));
  $('#cdName').textContent = c.name;
  $('#cdUntil').textContent = t('until').replace('{d}', new Date(c.at).toLocaleDateString(S.lang, { year: 'numeric', month: 'long', day: 'numeric' }));
  [left / 86400, left / 3600 % 24, left / 60 % 60, left % 60].forEach((x, i) => cdC[i].set(pad(x)));
  $('#cdPager').hidden = S.cds.length < 2; $('#cdPos').textContent = `${S.cdi + 1} / ${S.cds.length}`;

  const busy = S.timer.end || S.study.end || S.sw.from;
  document.title = busy ? current() + ' · Flip Clock' : 'Flip Clock';
  const m = $('#mini'); m.textContent = current() + '  ⤢';
  drawPip();
}

/* ---------- views, header buttons ---------- */
const TITLES = { clock: ['flip', 'clock'], study: ['studyT', 'hour'], timer: ['timer', 'timer'], stopwatch: ['stopwatch', 'watch'], countdown: ['countdown', 'cal'], alarm: ['alarmT', 'alarm'] };
function show(v) {
  if (!TITLES[v]) v = 'clock';
  S.view = v; save();
  $$('.view').forEach(x => x.hidden = x.id !== 'v-' + v);
  $$('#nav button').forEach(b => { const on = b.dataset.view === v; b.classList.toggle('on', on); b.setAttribute('aria-current', on); });
  $('#title').textContent = t(TITLES[v][0]);
  $('#brandIcon use').setAttribute('href', '#i-' + TITLES[v][1]);
  render();
}
$$('#nav button').forEach(b => b.onclick = () => show(b.dataset.view));
function applyLook() {
  document.documentElement.dataset.theme = S.theme; document.documentElement.lang = S.lang;
  $('meta[name=theme-color]').content = S.theme === 'dark' ? '#000000' : '#f2f2f7';
  $('#bTheme use').setAttribute('href', S.theme === 'dark' ? '#i-sun' : '#i-moon');
  $$('[data-t]').forEach(e => e.textContent = t(e.dataset.t));
  renderAlarms(); show(S.view);
}
$('#bTheme').onclick = () => { S.theme = S.theme === 'dark' ? 'light' : 'dark'; save(); applyLook(); };
$('#bLang').onclick = () => {
  const [f, sel] = field(t('language'), { options: Object.entries(NAMES), value: S.lang });
  openDlg(t('language'), [f], () => { S.lang = sel.value; save(); applyLook(); });
};
let installEvt;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvt = e; });
$('#bSettings').onclick = () => {
  const chk = (label, key) => field(label, { type: 'checkbox', checked: S[key] });
  const num = (label, key) => field(label, { type: 'number', min: 1, max: 180, required: true, value: S.mins[key] });
  const toggles = { h24: chk('24-hour clock', 'h24'), secs: chk('Show seconds', 'secs'), sound: chk('Sound', 'sound'), notify: chk('Notifications', 'notify'), keep: chk('Keep running in background', 'keep'), wake: chk('Keep screen on', 'wake'), auto: chk('Auto-start next session', 'auto') };
  const mins = { work: num(t('work') + ' (min)', 'work'), short: num(t('short') + ' (min)', 'short'), long: num(t('long') + ' (min)', 'long') };
  const test = el('button', { type: 'button', className: 'wide', textContent: 'Send test notification', onclick: async () => {
    const p = await askNotify();
    if (p === 'granted') { const was = S.notify; S.notify = true; notify('Flip Clock', 'Notifications are working'); S.notify = was; }
    else toast(p === 'denied' ? 'Notifications are blocked. Allow them in site settings.' : 'Notifications are not available here. On iPhone, add the app to the Home Screen first.');
  } });
  const install = el('button', { type: 'button', className: 'wide', textContent: 'Install app', onclick: async () => {
    if (installEvt) { await installEvt.prompt(); installEvt = null; }
    else toast('Use the browser menu: “Install app” or “Add to Home screen”.');
  } });
  const note = el('p', { className: 'note', textContent: 'Alarms ring while the app is open or minimised. They cannot ring after the app is fully closed or the phone has put it to sleep.' });
  openDlg(t('settings'), [...Object.values(toggles).map(x => x[0]), ...Object.values(mins).map(x => x[0]), test, install, note], () => {
    for (const k in toggles) S[k] = toggles[k][1].checked;
    for (const k in mins) { const v = Math.round(+mins[k][1].value); if (v !== S.mins[k]) { S.mins[k] = v; if (S.study.mode === k && !S.study.end) S.study.left = dur(k); } }
    if (S.notify) askNotify();
    wake(); keepAlive(); renderAlarms();
  });
};
$('#bFull').hidden = !document.documentElement.requestFullscreen;
$('#bFull').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {});
let idleT;
function activity() { document.body.classList.remove('idle'); clearTimeout(idleT); if (document.fullscreenElement) idleT = setTimeout(() => document.body.classList.add('idle'), 4000); }
['pointermove', 'pointerdown', 'keydown', 'fullscreenchange'].forEach(e => document.addEventListener(e, activity));

/* ---------- minimise: floating window, video picture-in-picture, or in-app bubble ---------- */
let pipWin, pipCanvas, pipVideo;
function drawPip() {
  const dark = S.theme === 'dark';
  if (pipWin && !pipWin.closed) pipWin.document.body.firstChild.textContent = current();
  if (pipCanvas) {
    const g = pipCanvas.getContext('2d'), s = current();
    g.fillStyle = dark ? '#000' : '#f2f2f7'; g.fillRect(0, 0, 640, 360);
    g.fillStyle = dark ? '#dbdbdb' : '#111'; g.font = `600 ${s.length > 5 ? 128 : 190}px -apple-system, InterLocal, Roboto, sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(s, 320, 188);
  }
}
async function minimise() {
  audio();
  try {
    if ('documentPictureInPicture' in window) {
      pipWin = await documentPictureInPicture.requestWindow({ width: 300, height: 140 });
      const b = pipWin.document.body, dark = S.theme === 'dark';
      b.style.cssText = `margin:0;height:100vh;display:grid;place-items:center;background:${dark ? '#000' : '#f2f2f7'};color:${dark ? '#dbdbdb' : '#111'};font:600 17vw -apple-system,Roboto,sans-serif;font-variant-numeric:tabular-nums`;
      b.append(pipWin.document.createElement('div')); drawPip(); return;
    }
    if (document.pictureInPictureEnabled && HTMLCanvasElement.prototype.captureStream) {
      if (!pipVideo) { pipCanvas = el('canvas', { width: 640, height: 360 }); drawPip(); pipVideo = el('video', { muted: true, playsInline: true }); pipVideo.srcObject = pipCanvas.captureStream(4); }
      drawPip(); await pipVideo.play(); drawPip(); await pipVideo.requestPictureInPicture(); return;
    }
  } catch {}
  document.body.classList.add('minimised'); $('#mini').hidden = false; render();
}
$('#bMini').onclick = minimise;
$('#mini').onclick = () => { document.body.classList.remove('minimised'); $('#mini').hidden = true; };

document.addEventListener('keydown', e => {
  if (e.target.closest('input,select,button,dialog')) return;
  if (e.code === 'Space') { const b = { study: '#sStart', timer: '#tStart', stopwatch: '#wStart' }[S.view]; if (b) { e.preventDefault(); $(b).click(); } }
  if (e.key === 'f') $('#bFull').click();
  if (e.key === 'm') minimise();
});

/* ---------- start ---------- */
function tick() { check(); render(); }
/* A worker keeps ticking in hidden tabs, where page timers are slowed down. */
try {
  const w = new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),250)'], { type: 'text/javascript' })));
  w.onmessage = tick;
} catch { setInterval(tick, 250); }
document.addEventListener('visibilitychange', () => { if (!document.hidden) { tick(); wake(); if (ac?.state !== 'running') ac?.resume(); } });
document.addEventListener('pointerdown', () => { if (S.alarms.some(a => a.on) || S.timer.end || S.study.end) { audio(); setTimeout(keepAlive, 50); } });
addEventListener('storage', e => { if (e.key === 'flipclock' && e.newValue) { try { S = { ...JSON.parse(e.newValue), view: S.view }; renderAlarms(); render(); } catch {} } });

const q = new URLSearchParams(location.search).get('view'); if (q) S.view = q;
fillFields(); renderLaps(); check(); applyLook(); wake();

if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !window.DEMO) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  navigator.serviceWorker.ready.then(r => swReg = r);
}
