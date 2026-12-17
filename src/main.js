import './style.css';
import * as spectral from 'spectral.js';
import { createMorph } from 'morphicons/dom';
import { Menu, X, ArrowDown, ChevronsDown, Plus, Minus, CodeXml, AudioLines, Mic } from 'lucide';
import { animate } from 'motion';
import { createHeroSurface } from './gl.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

/* motion-skills spring: { stiffness: 300, damping: 30 } is the "balanced default" */
const SPRING = { stiffness: 300, damping: 30 };
const SPRING_SOFT = { stiffness: 120, damping: 20 };

/* ---------------- Pigments: Flexoki tokens mixed with Spectral.js (Kubelka-Munk) ---------------- */
const C = (hex) => new spectral.Color(hex);
const PAPER = C('#FFFCF0'), INK = C('#100F0F');
const HOUSES = [
  { name: 'Uppercut Labs', pigment: 'Blue 600', hex: '#205EA6', glyph: CodeXml, cap: 'Plate III — Gilded' },
  { name: 'Lil Gohan', pigment: 'Magenta 600', hex: '#A02F6F', glyph: AudioLines, cap: 'Plate II — Resonance' },
  { name: 'Gohan FGC', pigment: 'Orange 600', hex: '#BC5215', glyph: Mic, cap: 'On the desk · headphones on' },
];
const PIG = HOUSES.map((h) => C(h.hex));
const EPS = 1e-4;
const hexToRgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

function pigmentAt(hc) {
  const i = Math.min(1, Math.floor(hc)), t = clamp(hc - i);
  const a = PIG[i], b = PIG[i + 1];
  const accent = spectral.mix([a, 1 - t + EPS], [b, t + EPS]);
  return {
    accent: accent.toString(),
    accentInk: spectral.mix([accent, 0.7], [INK, 0.3]).toString(),
    wash: spectral.mix([PAPER, 0.95], [a, (1 - t) * 0.05 + EPS], [b, t * 0.05 + EPS]).toString(),
    label: t < 0.02 ? HOUSES[i].pigment + ' · in paper 5%' : t > 0.98 ? HOUSES[i + 1].pigment + ' · in paper 5%' : HOUSES[i].pigment + ' × ' + HOUSES[i + 1].pigment + ' · ' + Math.round(t * 100) + '%',
  };
}

// hero atmosphere bar: 36 physically mixed steps through the three house pigments
const bar = $('[data-pigment-bar]');
if (bar) {
  const steps = 36;
  for (let s = 0; s < steps; s++) {
    const hc = (s / (steps - 1)) * 2;
    const i = document.createElement('i');
    i.style.background = pigmentAt(hc).accent;
    bar.append(i);
  }
  const tick = document.createElement('span'); tick.className = 'pigment__tick'; bar.append(tick);
  bar.style.position = 'relative';
  tick.style.cssText = 'position:absolute;top:-4px;bottom:-4px;width:2px;background:#FFFCF0;left:0;transition:left .2s linear';
}
const pigLabel = $('[data-pigment-label]');
const heroLabels = $$('[data-pigment-label]');

let lastHc = -1, hero = null;
function applyPigment(hc) {
  if (Math.abs(hc - lastHc) < 0.004) return;
  lastHc = hc;
  const p = pigmentAt(hc);
  root.style.setProperty('--accent', p.accent);
  root.style.setProperty('--accent-ink', p.accentInk);
  root.style.setProperty('--wash', p.wash);
  heroLabels.forEach((el) => (el.textContent = p.label));
  const tick = $('.pigment__tick'); if (tick) tick.style.left = 'calc(' + (hc / 2) * 100 + '% - 1px)';
  if (hero) hero.tint = hexToRgb(p.accent);
}

// index ledger rows inked with each house pigment (pigment 72% + ink 28%)
$$('.ledger tbody tr').forEach((tr) => {
  const i = +tr.dataset.row; tr.style.setProperty('--row-ink', spectral.mix([PIG[i], 0.72], [INK, 0.28]).toString());
});

/* ---------------- Morphicons ---------------- */
const icon = (sel, ic, el = document) => { const p = $(sel, el); return p ? createMorph(p, ic, { reducedMotion: 'user', strokeWidth: 1.5 }) : null; };
const menuIcon = icon('[data-icon="menu"]', Menu);
const cueIcon = icon('[data-icon="cue"]', ArrowDown);
const dossierIcon = icon('[data-icon="dossier"]', HOUSES[0].glyph);
const closeIcon = icon('[data-icon="close"]', Plus);
const tabIcons = $$('.houses__tabs [data-icon="tab"]').map((p, i) => createMorph(p, i === 0 ? Minus : Plus, { reducedMotion: 'user', strokeWidth: 1.5 }));

const cue = $('.cue');
if (cue && matchMedia('(hover: hover) and (pointer: fine)').matches) {
  cue.addEventListener('pointerenter', () => cueIcon.morphTo(ChevronsDown, SPRING));
  cue.addEventListener('pointerleave', () => cueIcon.morphTo(ArrowDown, SPRING));
}

/* ---------------- Nav, sheet, clock ---------------- */
const nav = $('#nav'), sheet = $('#sheet'), menuBtn = $('.nav__menu');
function setSheet(open) {
  sheet.hidden = !open; menuBtn.setAttribute('aria-expanded', String(open)); menuBtn.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  menuIcon.morphTo(open ? X : Menu, SPRING);
  nav.dataset.tone = open ? 'dark' : toneFor(); nav.classList.toggle('is-open', open);
  root.style.overflow = open ? 'hidden' : '';
}
menuBtn.addEventListener('click', () => setSheet(sheet.hidden));
$$('#sheet a').forEach((a) => a.addEventListener('click', () => setSheet(false)));
const clockFmt = new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'America/Chicago' });
const tickClock = () => $$('[data-clock]').forEach((el) => (el.textContent = clockFmt.format(new Date()) + ' CT'));
tickClock(); setInterval(tickClock, 30000);

/* ---------------- Count (scroll-craft: cubic ease-out, 1.4s, once) ---------------- */
function count(el) {
  if (el.dataset.counted) return; el.dataset.counted = '1';
  const to = +el.dataset.count; if (reduced) { el.textContent = String(to); return; }
  const t0 = performance.now(), dur = 1400;
  const step = (now) => { const t = clamp((now - t0) / dur); el.textContent = String(Math.round(to * (1 - Math.pow(1 - t, 3)))); if (t < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
const io = new IntersectionObserver((ents) => ents.forEach((e) => { if (e.isIntersecting) { count(e.target); io.unobserve(e.target); } }), { threshold: 0.5 });
$$('.ledger [data-count]').forEach((el) => io.observe(el));

/* ---------------- Preface: kinetic words ---------------- */
const words = [];
const wordsHost = $('[data-words]');
if (wordsHost) {
  const wrap = (node) => {
    [...node.childNodes].forEach((n) => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach((tok) => {
          if (!tok) return;
          if (/^\s+$/.test(tok)) frag.append(tok);
          else { const s = document.createElement('span'); s.className = 'w'; s.textContent = tok; words.push(s); frag.append(s); }
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1) wrap(n);
    });
  };
  wrap(wordsHost);
  wordsHost.setAttribute('aria-label', wordsHost.textContent);
}

/* ---------------- Houses ---------------- */
const housesEl = $('#houses');
const copies = $$('.hcopy'), plates = $$('.plate'), tabs = $$('.houses__tabs [role="tab"]');
const plateFrame = $('[data-plate-frame]'), plateCap = $('[data-plate-cap]'), houseNum = $('[data-house-num]');
let active = -1;
function setHouse(i) {
  if (i === active) return;
  const prev = active; active = i;
  copies.forEach((c, k) => { c.classList.toggle('is-on', k === i); c.setAttribute('aria-hidden', String(k !== i)); });
  tabs.forEach((t, k) => { t.setAttribute('aria-selected', String(k === i)); t.tabIndex = k === i ? 0 : -1; if (prev !== -1 && (k === i || k === prev)) tabIcons[k].morphTo(k === i ? Minus : Plus, SPRING); });
  if (prev !== -1) dossierIcon.morphTo(HOUSES[i].glyph, SPRING_SOFT);
  plateCap.textContent = HOUSES[i].cap; houseNum.textContent = '0' + (i + 1);
  const n = $('[data-count]', copies[i]); if (n) count(n);
}
function goHouse(i) {
  const top = housesEl.offsetTop, travel = housesEl.offsetHeight - innerHeight;
  const target = [0.08, 0.5, 0.9][i];
  scrollTo({ top: top + travel * target, behavior: reduced ? 'auto' : 'smooth' });
}
tabs.forEach((t, i) => {
  t.addEventListener('click', () => goHouse(i));
  t.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { const n = (i + (e.key === 'ArrowRight' ? 1 : 2)) % 3; tabs[n].focus(); goHouse(n); } });
});
if (matchMedia('(hover: hover) and (pointer: fine)').matches) {
  plateFrame.addEventListener('pointermove', (e) => { const r = plateFrame.getBoundingClientRect(); plateFrame.style.setProperty('--mx', ((e.clientX - r.left) / r.width) * 100 + '%'); plateFrame.style.setProperty('--my', ((e.clientY - r.top) / r.height) * 100 + '%'); });
}

/* ---------------- Dossier drawer (spring, after SmoothUI drawers) ---------------- */
const dossier = $('#dossier'), panel = $('.dossier__panel'), scrim = $('.dossier__scrim'), dBody = $('[data-dossier-body]'), dKind = $('[data-dossier-kind]');
let lastFocus = null, closing = false;
const isSheet = () => matchMedia('(max-width: 760px)').matches;
function openDossier(i) {
  lastFocus = document.activeElement;
  dBody.replaceChildren($('#dossier-' + i).content.cloneNode(true));
  dKind.textContent = ['Maison I · Software & Systems', 'Maison II · Sound & Catalog', 'Maison III · Commentary & Arena'][i];
  dossier.hidden = false; panel.scrollTop = 0; root.style.overflow = 'hidden';
  closeIcon.set(Plus); requestAnimationFrame(() => closeIcon.morphTo(X, SPRING));
  const axis = isSheet() ? 'y' : 'x';
  if (reduced) { scrim.style.opacity = 1; panel.style.transform = 'none'; }
  else {
    animate(scrim, { opacity: [0, 1] }, { duration: 0.3, ease: [0.23, 1, 0.32, 1] });
    animate(panel, { [axis]: ['100%', '0%'] }, { type: 'spring', ...SPRING });
    animate($$('.dossier__body > *'), { opacity: [0, 1], y: [16, 0] }, { duration: 0.6, ease: [0.16, 1, 0.3, 1], delay: (k) => 0.08 + Math.min(k, 8) * 0.05 });
  }
  panel.focus({ preventScroll: true });
}
async function closeDossier() {
  if (dossier.hidden || closing) return; closing = true;
  closeIcon.morphTo(Plus, SPRING);
  const axis = isSheet() ? 'y' : 'x';
  if (!reduced) await Promise.all([animate(scrim, { opacity: 0 }, { duration: 0.25 }), animate(panel, { [axis]: '100%' }, { duration: 0.42, ease: [0.65, 0, 0.35, 1] })]);
  dossier.hidden = true; root.style.overflow = ''; closing = false;
  if (lastFocus) lastFocus.focus({ preventScroll: true });
}
$('[data-open-dossier]').addEventListener('click', () => openDossier(active < 0 ? 0 : active));
$$('[data-close-dossier]').forEach((b) => b.addEventListener('click', closeDossier));
addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (!dossier.hidden) closeDossier(); else if (!sheet.hidden) setSheet(false); }
  if (e.key === 'Tab' && !dossier.hidden) {
    const f = $$('a[href], button', panel); if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
});

/* ---------------- Hero surface ---------------- */
const heroEl = $('.hero');
hero = createHeroSurface($('#gl'), '/assets/plates/nocturne-l.webp', { focal: [0.55, 0.42], reduced });
if (hero) hero.onReady(() => heroEl.classList.add('gl-on'));

/* ---------------- Scroll engine (scroll-craft: acts, lerped playhead 0.18) ---------------- */
const acts = [
  { el: $('#preface'), p: 0, raw: 0 },
  { el: housesEl, p: 0, raw: 0 },
  { el: $('#lookbook'), p: 0, raw: 0 },
];
const LERP = reduced ? 1 : 0.18;
const track = $('[data-track]'), lookBar = $('[data-look-bar]'), lookN = $('[data-look-n]');
const toneFor = () => (scrollY > heroEl.offsetHeight - nav.offsetHeight ? 'light' : 'dark');

function frame() {
  const vh = innerHeight;
  for (const a of acts) {
    const r = a.el.getBoundingClientRect();
    a.raw = clamp(-r.top / Math.max(1, r.height - vh));
    a.p += (a.raw - a.p) * LERP;
    if (Math.abs(a.raw - a.p) < 0.0005) a.p = a.raw;
  }
  // hero
  const hp = clamp(scrollY / heroEl.offsetHeight);
  if (hero) hero.scroll = hp;
  if (sheet.hidden) nav.dataset.tone = toneFor();

  // preface words
  const pp = acts[0].p, lit = Math.round(clamp(pp * 1.35 + 0.05) * words.length);
  words.forEach((w, k) => w.classList.toggle('on', k < lit));

  // houses
  const p = acts[1].p;
  const r1 = smooth(0.26, 0.40, p), r2 = smooth(0.60, 0.74, p);
  const hc = r1 + r2;
  applyPigment(hc);
  setHouse(hc < 0.5 ? 0 : hc < 1.5 ? 1 : 2);
  const reveal = [1, r1, r2];
  plates.forEach((pl, k) => {
    pl.style.clipPath = 'inset(' + ((1 - reveal[k]) * 100).toFixed(2) + '% 0 0 0)';
    const local = clamp(p * 3 - k + 0.5, 0, 2) / 2;
    pl.style.setProperty('--py', (local * 12).toFixed(2));
    pl.style.setProperty('--ps', (1.08 - reveal[k] * 0.04).toFixed(4));
  });
  plateFrame.style.setProperty('--sx', (100 - p * 100).toFixed(1) + '%');
  tabs.forEach((t, k) => t.querySelector('b').style.transform = 'scaleX(' + clamp(p * 3 - k).toFixed(3) + ')');

  // lookbook pan
  const lp = acts[2].p;
  const travel = Math.max(0, track.scrollWidth - innerWidth);
  track.style.transform = 'translate3d(' + (-travel * lp).toFixed(1) + 'px,0,0)';
  lookBar.style.transform = 'scaleX(' + lp.toFixed(3) + ')';
  lookN.textContent = '0' + (1 + Math.min(6, Math.floor(lp * 7))) + ' / 07';

  requestAnimationFrame(frame);
}
applyPigment(0);
requestAnimationFrame(frame);
