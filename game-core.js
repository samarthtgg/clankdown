'use strict';

/* ================================================================
   CLANKDOWN — robots, arena, boss
   ================================================================ */

const WORLD = { w: 1200, h: 720 };
const ARENA = { x: 70, y: 96, w: 1060, h: 548 };
const MATCH_TIME = 120;

const ROBOTS = {
  tenderiser: {
    name: 'TENDERISER', decal: 'MEAT YOUR MAKER',
    weapon: 'Mallet', body: 'Cleaver · Chopping board', abilityName: 'Ground Slam',
    desc: 'A giant meat mallet on a long handle. Hits hard from range, then has to reload. Ground Slam throws every nearby bot away.',
    statsRows: [['Weight', '105 kg', 0.72], ['Speed', '15 km/h', 0.62], ['Push', '169 kgf', 0.78], ['Reload', '1.6 s', 0.42]],
    color: '#25bfb6', color2: '#0c5f5b', accent: '#f2c230', hull: '#e8e3d4',
    hp: 100, speedPx: 215, dmg: 18, range: 126, arc: 1.2, pushPx: 440, reload: 1.6, radius: 42,
    ability: 'slam', abilityCd: 8, abilityCdMax: 8, weaponType: 'mallet', glyph: 'T'
  },
  hotpotato: {
    name: 'HOT POTATO', decal: 'SPUD GUN',
    weapon: 'Chain Flail', body: 'Light frame · Twin motor', abilityName: 'Overheat',
    desc: 'Light and quick. Short weak hits come fast. Overheat doubles the swing rate for a few seconds, but you take more damage while it burns.',
    statsRows: [['Weight', '64 kg', 0.34], ['Speed', '21 km/h', 0.92], ['Push', '96 kgf', 0.3], ['Reload', '0.6 s', 0.86]],
    color: '#e2582a', color2: '#7a2a10', accent: '#ffd23e', hull: '#ded7c2',
    hp: 85, speedPx: 275, dmg: 7, range: 88, arc: 1.6, pushPx: 150, reload: 0.6, radius: 36,
    ability: 'overheat', abilityCd: 9, abilityCdMax: 9, weaponType: 'flail', glyph: 'H'
  },
  sundayroast: {
    name: 'SUNDAY ROAST', decal: 'WELL DONE',
    weapon: 'Ram Plate', body: 'Heavy chassis · Steel cowl', abilityName: 'Steam Charge',
    desc: 'Slow and very heavy. The ram plate throws bots far. Steam Charge rockets straight ahead and cannot stop until it hits something.',
    statsRows: [['Weight', '148 kg', 1.0], ['Speed', '11 km/h', 0.4], ['Push', '240 kgf', 1.0], ['Reload', '1.2 s', 0.56]],
    color: '#d98a24', color2: '#6b3c0b', accent: '#ffcf3d', hull: '#d3cbb6',
    hp: 125, speedPx: 180, dmg: 15, range: 76, arc: 1.25, pushPx: 580, reload: 1.2, radius: 48,
    ability: 'charge', abilityCd: 8, abilityCdMax: 8, weaponType: 'ram', glyph: 'S'
  },
  chinashop: {
    name: 'CHINA SHOP', decal: 'HANDLE WITH CARE',
    weapon: 'Spinning Blade', body: 'Wide frame · Guard arms', abilityName: 'Whirl',
    desc: 'A wide blade hits on both sides. Whirl turns the bot into a grinder that damages everything around it for a moment.',
    statsRows: [['Weight', '92 kg', 0.62], ['Speed', '16 km/h', 0.68], ['Push', '138 kgf', 0.5], ['Reload', '0.9 s', 0.68]],
    color: '#c9302c', color2: '#651412', accent: '#ffd23e', hull: '#e6dfd0',
    hp: 100, speedPx: 225, dmg: 12, range: 98, arc: 2.5, pushPx: 270, reload: 0.9, radius: 42,
    ability: 'whirl', abilityCd: 8, abilityCdMax: 8, weaponType: 'blade', glyph: 'C'
  }
};
const ROSTER = ['tenderiser', 'hotpotato', 'sundayroast', 'chinashop'];

const BOSS = {
  name: 'KISSING GATE', isBoss: true,
  color: '#3f9e4d', color2: '#163d1c', accent: '#d92b2b', hull: '#cfd3c4',
  hp: 180, speedPx: 140, dmg: 13, range: 124, arc: 1.9, pushPx: 360, reload: 2.9, radius: 56,
  weaponType: 'pillar'
};

const GRATES = [{ x: 250, y: 230 }, { x: 950, y: 230 }, { x: 390, y: 545 }, { x: 810, y: 545 }];
const GRATE_INNER = 42, GRATE_OUTER = 62;

/* ================= SMALL HELPERS ================= */
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand = (a, b) => a + Math.random() * (b - a);
const TAU = Math.PI * 2;
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function normAngle(a) { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; }
function turnToward(cur, target, maxStep) {
  const d = normAngle(target - cur);
  return cur + clamp(d, -maxStep, maxStep);
}
function rr(c, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  c.beginPath();
  c.moveTo(x + r, y);
  c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
  c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
  c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y);
  c.closePath();
}

/* ================= DOM ================= */
const $ = (id) => document.getElementById(id);
const selectScreen = $('selectScreen'), battleScreen = $('battleScreen');
const canvas = $('gameCanvas'), ctx = canvas.getContext('2d');
const previewCanvas = $('previewCanvas'), pctx = previewCanvas.getContext('2d');

/* ================= STATE ================= */
let mode = 'select';
let selected = 'tenderiser';
let trophies = 0;
try { trophies = parseInt(localStorage.getItem('clankdown_trophies') || '0', 10) || 0; } catch (e) { trophies = 0; }

const game = {
  active: false, paused: false, over: false, time: MATCH_TIME, elapsed: 0,
  player: null, boss: null, winner: null,
  floaters: [], parts: [], rings: [], arcs: [], shake: 0, shakeT: 0
};

const input = { x: 0, y: 0, attack: false, shield: false, keys: new Set() };

/* ================= ROBOT ART ================= */
const REST = { mallet: -0.55, flail: -0.45, ram: 0, blade: 0, pillar: 0 };

function swingAngle(b, t) {
  const def = b.def;
  if (b.whirlT > 0) return (t || 0) * 22;
  if (b.swingT >= 0) {
    const k = clamp(b.swingT / 0.34, 0, 1);
    const ease = 1 - Math.pow(1 - k, 2);
    return lerp(-1.15, 1.0, ease);
  }
  return (b.restSwing !== undefined) ? b.restSwing : (REST[def.weaponType] || 0);
}

function drawWeapon(c, def, armLen, R, b, t) {
  switch (def.weaponType) {
    case 'mallet': {
      c.fillStyle = '#a86a2c';
      rr(c, R * 0.05, -6, armLen - R * 0.05, 12, 6); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 2; c.stroke();
      const hx = armLen, hw = 28, hh = 62;
      const hg = c.createLinearGradient(hx - hw / 2, 0, hx + hw / 2, 0);
      hg.addColorStop(0, '#8a9298'); hg.addColorStop(0.45, '#e4ebee'); hg.addColorStop(1, '#7b848a');
      c.fillStyle = hg; rr(c, hx - hw / 2, -hh / 2, hw, hh, 6); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#b3762f';
      rr(c, hx - hw / 2, -hh / 2, hw, 9, 4); c.fill();
      rr(c, hx - hw / 2, hh / 2 - 9, hw, 9, 4); c.fill();
      c.fillStyle = '#333a3f'; c.beginPath(); c.arc(hx, 0, 4, 0, TAU); c.fill();
      break;
    }
    case 'flail': {
      c.fillStyle = '#8d5a24';
      rr(c, R * 0.1, -5, armLen * 0.35, 10, 5); c.fill();
      const cx = R * 0.1 + armLen * 0.35;
      for (let i = 1; i <= 3; i++) {
        c.fillStyle = i % 2 ? '#cfd6da' : '#8f989e';
        c.beginPath(); c.arc(cx + i * (armLen * 0.7 / 4.4), 0, 4.5, 0, TAU); c.fill();
      }
      const bx = armLen;
      const bg = c.createRadialGradient(bx - 6, -6, 2, bx, 0, 18);
      bg.addColorStop(0, '#ffb45a'); bg.addColorStop(0.6, '#e2582a'); bg.addColorStop(1, '#7a2a10');
      c.fillStyle = bg; c.beginPath(); c.arc(bx, 0, 16, 0, TAU); c.fill();
      c.strokeStyle = '#ffd23e'; c.lineWidth = 2.5; c.stroke();
      break;
    }
    case 'ram': {
      c.fillStyle = '#4b5257';
      rr(c, R * 0.1, -R * 0.5, armLen - R * 0.1, 10, 4); c.fill();
      rr(c, R * 0.1, R * 0.5 - 10, armLen - R * 0.1, 10, 4); c.fill();
      const px = armLen;
      const pg = c.createLinearGradient(px, 0, px + 18, 0);
      pg.addColorStop(0, '#e6ebed'); pg.addColorStop(0.5, '#aeb6ba'); pg.addColorStop(1, '#767e84');
      c.fillStyle = pg; rr(c, px, -R * 0.85, 18, R * 1.7, 5); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 2; c.stroke();
      c.fillStyle = '#e3b41c';
      for (let y = -R * 0.85 + 8; y < R * 0.85 - 6; y += 16) {
        rr(c, px + 2, y, 14, 8, 2); c.fill();
      }
      break;
    }
    case 'blade': {
      c.fillStyle = '#3c4347';
      rr(c, R * 0.1, -5, armLen - R * 0.1, 10, 5); c.fill();
      const bx = armLen;
      c.save();
      c.translate(bx, 0);
      c.rotate((t || 0) * 9 + (b.whirlT > 0 ? (t || 0) * 14 : 0));
      c.fillStyle = '#9aa3a8'; c.beginPath(); c.arc(0, 0, 15, 0, TAU); c.fill();
      const bg = c.createLinearGradient(-26, -26, 26, 26);
      bg.addColorStop(0, '#f0f4f5'); bg.addColorStop(1, '#8b949a');
      c.fillStyle = bg;
      for (let i = 0; i < 3; i++) {
        c.save(); c.rotate(i * TAU / 3);
        c.beginPath(); c.moveTo(10, -9); c.lineTo(32, -4); c.lineTo(36, 0); c.lineTo(32, 4); c.lineTo(10, 9); c.closePath(); c.fill();
        c.restore();
      }
      c.fillStyle = '#c9302c'; c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fill();
      c.restore();
      break;
    }
    case 'pillar': {
      c.fillStyle = '#7d1616';
      rr(c, R * 0.05, -9, armLen, 18, 6); c.fill();
      c.fillStyle = '#e03434';
      rr(c, R * 0.05, -9, armLen, 7, 4); c.fill();
      const hx = armLen, hw = 30, hh = 78;
      const hg = c.createLinearGradient(hx - hw / 2, 0, hx + hw / 2, 0);
      hg.addColorStop(0, '#8f979c'); hg.addColorStop(0.5, '#dee4e7'); hg.addColorStop(1, '#778087');
      c.fillStyle = hg; rr(c, hx - hw / 2, -hh / 2, hw, hh, 6); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 2.5; c.stroke();
      c.fillStyle = '#d92b2b';
      rr(c, hx - hw / 2, -hh / 2 + 8, hw, 10, 3); c.fill();
      rr(c, hx - hw / 2, hh / 2 - 18, hw, 10, 3); c.fill();
      break;
    }
  }
}

function paintBot(c, def, b, t) {
  const R = b.radius;
  const wing = Math.sin(t * 6) * 2;
  // wheels
  c.fillStyle = '#0c0f12';
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
    rr(c, sx * R * 0.62 - R * 0.28, sy * R * 0.74 - R * 0.22, R * 0.56, R * 0.44, R * 0.14); c.fill();
  }
  // boss green gate frame arms
  if (def.isBoss) {
    c.fillStyle = def.color2;
    rr(c, R * 0.2, -R * 0.98, R * 0.34, R * 1.96, 6); c.fill();
    c.fillStyle = def.color;
    rr(c, R * 0.24, -R * 0.92, R * 0.22, R * 1.84, 5); c.fill();
  }
  // chassis
  const g = c.createLinearGradient(-R, -R, R, R);
  g.addColorStop(0, def.color); g.addColorStop(0.55, def.color2); g.addColorStop(1, '#050708');
  c.fillStyle = g;
  rr(c, -R, -R * 0.86, R * 2, R * 1.72, R * 0.32); c.fill();
  c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3; c.stroke();
  // hull bumper
  c.fillStyle = def.hull;
  rr(c, R * 0.46, -R * 0.66 + wing * 0.2, R * 0.5, R * 1.32, 6); c.fill();
  c.fillStyle = 'rgba(0,0,0,.25)';
  rr(c, R * 0.46, -R * 0.66 + wing * 0.2, R * 0.5, R * 0.2, 6); c.fill();
  // accent stripe + hatch
  c.fillStyle = def.accent;
  rr(c, -R * 0.78, -R * 0.74, R * 0.2, R * 1.48, 4); c.fill();
  c.fillStyle = 'rgba(0,0,0,.35)';
  rr(c, -R * 0.34, -R * 0.3, R * 0.6, R * 0.6, 6); c.fill();
  // bolts
  c.fillStyle = 'rgba(255,255,255,.35)';
  for (const p of [[-R * 0.5, -R * 0.55], [-R * 0.5, R * 0.55], [R * 0.78, -R * 0.55], [R * 0.78, R * 0.55]]) {
    c.beginPath(); c.arc(p[0], p[1], R * 0.055, 0, TAU); c.fill();
  }
  if (def.isBoss) {
    // red lamp
    c.fillStyle = '#ff4646';
    c.beginPath(); c.arc(-R * 0.55, 0, R * 0.16, 0, TAU); c.fill();
    c.fillStyle = 'rgba(255,255,255,.6)';
    c.beginPath(); c.arc(-R * 0.58, -R * 0.05, R * 0.06, 0, TAU); c.fill();
  }
  // weapon
  c.save();
  c.rotate(swingAngle(b, t));
  const armLen = def.isBoss ? R * 2.15 : Math.max(R * 1.55, def.range * 0.64);
  drawWeapon(c, def, armLen, R, b, t);
  c.restore();
  // hit flash
  if (b.hitFlash > 0) {
    c.fillStyle = `rgba(255,255,255,${clamp(b.hitFlash * 3, 0, 0.75)})`;
    rr(c, -R, -R * 0.86, R * 2, R * 1.72, R * 0.32); c.fill();
  }
  // overheat glow
  if (b.overheatT > 0) {
    c.strokeStyle = `rgba(255,140,50,${0.55 + 0.35 * Math.sin(t * 18)})`;
    c.lineWidth = 5;
    c.beginPath(); c.ellipse(0, 0, R * 1.25, R * 1.1, 0, 0, TAU); c.stroke();
  }
  // shield bubble
  if (b.shieldOn && b.shieldMeter > 0) {
    c.save();
    c.strokeStyle = 'rgba(255,224,110,.95)';
    c.lineWidth = 9; c.lineCap = 'round';
    c.shadowColor = '#ffd23e'; c.shadowBlur = 18;
    c.beginPath(); c.arc(0, 0, R * 1.5, -0.85, 0.85); c.stroke();
    c.restore();
  }
}

/* ================= FX ================= */
function sparks(x, y, ang, spread, n, colors, speed) {
  for (let i = 0; i < n; i++) {
    const a = ang + rand(-spread, spread);
    const sp = rand(speed * 0.35, speed);
    game.parts.push({
      x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      t: 0, dur: rand(0.22, 0.5),
      color: colors[(Math.random() * colors.length) | 0], size: rand(2, 4.6)
    });
  }
}
