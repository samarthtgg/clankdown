'use strict';
function updateHud() {
  const p = game.player, b = game.boss;
  if (!p) return;
  $('pHp').style.width = (p.hp / p.maxHp * 100) + '%';
  $('bHp').style.width = (b.hp / b.maxHp * 100) + '%';
  $('pShield').style.width = p.shieldMeter + '%';
  $('pBoost').style.width = p.boostMeter + '%';

  const tm = Math.max(0, game.time);
  const mm = Math.floor(tm / 60);
  const ss = Math.floor(tm % 60);
  const timer = $('timer');
  timer.textContent = mm + ':' + String(ss).padStart(2, '0');
  timer.classList.toggle('low', tm <= 15);

  const wb = $('btnWeapon');
  wb.classList.toggle('cooling', p.reload > 0 || p.whirlT > 0 || p.chargeT > 0);
  $('btnShield').classList.toggle('on', p.shieldOn);
  const ab = $('btnAbility');
  const cd = $('abilityCd');
  if (p.abilityCd > 0) {
    ab.classList.add('cooling');
    cd.classList.remove('hidden');
    cd.textContent = Math.ceil(p.abilityCd);
  } else {
    ab.classList.remove('cooling');
    cd.classList.add('hidden');
  }
}

/* ================= PICK SCREEN ================= */
function updateSelectUI() {
  const def = ROBOTS[selected];
  $('selName').textContent = def.name;
  $('selWeapon').textContent = def.weapon;
  $('selBody').textContent = def.body;
  $('selAbility').textContent = def.abilityName;
  $('selDesc').textContent = def.desc;
  $('selWIcon').textContent = def.glyph;
  $('trophyCount').textContent = String(trophies);

  const list = $('statsList');
  list.innerHTML = '';
  for (const [label, val, frac] of def.statsRows) {
    const row = document.createElement('div');
    row.className = 'stat-row';
    const head = document.createElement('div');
    head.className = 'stat-head';
    const l = document.createElement('span'); l.className = 'stat-label'; l.textContent = label;
    const v = document.createElement('span'); v.className = 'stat-val'; v.textContent = val;
    head.append(l, v);
    const bar = document.createElement('div'); bar.className = 'stat-bar';
    const fill = document.createElement('i'); fill.style.width = Math.round(frac * 100) + '%';
    bar.appendChild(fill);
    row.append(head, bar);
    list.appendChild(row);
  }

  for (const el of document.querySelectorAll('#roster .card')) {
    el.classList.toggle('sel', el.dataset.key === selected);
  }
}

function drawCardArt(cv, def) {
  const c = cv.getContext('2d');
  const w = cv.width, h = cv.height;
  c.clearRect(0, 0, w, h);
  const R = def.radius;
  const reach = def.isBoss ? R * 2.3 : Math.max(R * 1.55, def.range * 0.64);
  const halfW = R + reach * 0.72 + 6;
  const halfH = Math.max(R * 1.2, reach * 0.6);
  const s = Math.min(w / (halfW * 2), h / (halfH * 2)) * 0.95;
  c.save();
  c.translate(w / 2 - w * 0.04, h / 2 + 2);
  c.scale(s, s);
  c.rotate(-0.5);
  paintBot(c, def, { def, radius: R, swingT: -1, hitFlash: 0, shieldOn: false, shieldMeter: 100, overheatT: 0, whirlT: 0, restSwing: -0.2 }, 0);
  c.restore();
}

function buildRoster() {
  const roster = $('roster');
  roster.innerHTML = '';
  for (const key of ROSTER) {
    const def = ROBOTS[key];
    const card = document.createElement('div');
    card.className = 'card';
    card.dataset.key = key;
    const cv = document.createElement('canvas');
    cv.width = 260; cv.height = 150;
    const name = document.createElement('div');
    name.className = 'cname';
    name.textContent = def.name;
    const tr = document.createElement('div');
    tr.className = 'trophies';
    tr.textContent = '🏆🏆🏆';
    card.append(cv, name, tr);
    card.addEventListener('click', () => { selected = key; updateSelectUI(); });
    roster.appendChild(card);
    requestAnimationFrame(() => drawCardArt(cv, def));
  }
  updateSelectUI();
}

function drawPreview(t) {
  const c = pctx;
  const cw = previewCanvas.width, ch = previewCanvas.height;
  c.clearRect(0, 0, cw, ch);
  const def = ROBOTS[selected];
  const cx = cw / 2, cy = ch * 0.56;

  // glow
  const g = c.createRadialGradient(cx, cy, 10, cx, cy, 210);
  g.addColorStop(0, 'rgba(47,208,198,.22)');
  g.addColorStop(1, 'rgba(47,208,198,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, cw, ch);

  // pedestal (like the game's display platform)
  c.save();
  c.fillStyle = 'rgba(0,0,0,.5)';
  c.beginPath(); c.ellipse(cx, cy + 62, 186, 62, 0, 0, TAU); c.fill();
  c.fillStyle = '#1a2328';
  c.beginPath(); c.ellipse(cx, cy + 46, 176, 86, 0, 0, TAU); c.fill();
  c.strokeStyle = '#2f3c43'; c.lineWidth = 9;
  c.beginPath(); c.ellipse(cx, cy + 46, 176, 86, 0, 0, TAU); c.stroke();
  c.strokeStyle = '#e3b41c'; c.lineWidth = 8;
  c.setLineDash([18, 13]);
  c.beginPath(); c.ellipse(cx, cy + 46, 156, 72, 0, t * 0.3, t * 0.3 + TAU); c.stroke();
  c.setLineDash([]);
  c.strokeStyle = 'rgba(255,255,255,.14)'; c.lineWidth = 4;
  c.beginPath(); c.ellipse(cx, cy + 46, 132, 58, 0, 0, TAU); c.stroke();
  c.restore();

  // robot
  const R = def.radius;
  const s = 2.05;
  c.save();
  c.translate(cx, cy - 6 + Math.sin(t * 2.1) * 7);
  c.rotate(-0.42 + Math.sin(t * 0.9) * 0.07);
  c.scale(s, s);
  paintBot(c, def, { def, radius: R, swingT: -1, hitFlash: 0, shieldOn: false, shieldMeter: 100, overheatT: 0, whirlT: 0, restSwing: -0.15 }, t);
  c.restore();
}

/* ================= INPUT EVENTS ================= */
const joy = { active: false, x: 0, y: 0, attack: false, shield: false, id: null };
const joyZone = $('joyZone'), joyBase = $('joyBase'), joyKnob = $('joyKnob');

function setKnob(dx, dy) {
  joyKnob.style.transform = `translate(${dx}px, ${dy}px)`;
}
joyZone.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  joy.id = e.pointerId;
  joy.active = true;
  try { joyZone.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
  moveJoy(e);
});
joyZone.addEventListener('pointermove', (e) => {
  if (!joy.active || e.pointerId !== joy.id) return;
  moveJoy(e);
});
function releaseJoy(e) {
  if (e && joy.id !== null && e.pointerId !== joy.id) return;
  joy.active = false; joy.x = 0; joy.y = 0; joy.id = null;
  setKnob(0, 0);
}
joyZone.addEventListener('pointerup', releaseJoy);
joyZone.addEventListener('pointercancel', releaseJoy);
joyZone.addEventListener('lostpointercapture', releaseJoy);

function moveJoy(e) {
  const r = joyBase.getBoundingClientRect();
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  const maxR = r.width * 0.36;
  let dx = e.clientX - cx, dy = e.clientY - cy;
  const d = Math.hypot(dx, dy);
  if (d > maxR) { dx = dx / d * maxR; dy = dy / d * maxR; }
  joy.x = dx / maxR; joy.y = dy / maxR;
  setKnob(dx, dy);
}

// action buttons
const btnWeapon = $('btnWeapon');
btnWeapon.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  joy.attack = true;
  try { btnWeapon.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
});
const stopAttack = () => { joy.attack = false; };
btnWeapon.addEventListener('pointerup', stopAttack);
btnWeapon.addEventListener('pointercancel', stopAttack);
btnWeapon.addEventListener('lostpointercapture', stopAttack);

$('btnBoost').addEventListener('pointerdown', (e) => { e.preventDefault(); tryBoost(); });
$('btnAbility').addEventListener('pointerdown', (e) => { e.preventDefault(); tryAbility(); });

const btnShield = $('btnShield');
btnShield.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  joy.shield = true;
  try { btnShield.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
});
const stopShield = () => { joy.shield = false; };
btnShield.addEventListener('pointerup', stopShield);
btnShield.addEventListener('pointercancel', stopShield);
btnShield.addEventListener('lostpointercapture', stopShield);

window.addEventListener('keydown', (e) => {
  if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault();
  input.keys.add(e.code);
  if (e.code === 'KeyU' && !e.repeat) tryAbility();
  if (e.code === 'KeyK' && !e.repeat) tryBoost();
  if (e.code === 'Escape' && mode === 'battle') togglePause();
});
window.addEventListener('keyup', (e) => { input.keys.delete(e.code); });
window.addEventListener('blur', () => {
  input.keys.clear();
  joy.attack = false; joy.shield = false;
  if (mode === 'battle' && game.active && !game.over) togglePause(true);
});

/* ================= UI EVENTS ================= */
$('backBtn').addEventListener('click', () => { /* intro screen is the pick screen */ });
$('chooseBtn').addEventListener('click', () => startBattle(selected));
$('pauseBtn').addEventListener('click', () => togglePause());
$('resumeBtn').addEventListener('click', () => togglePause(false));
$('quitBtn').addEventListener('click', () => {
  togglePause(false);
  game.active = false;
  battleScreen.classList.add('hidden');
  selectScreen.classList.remove('hidden');
  mode = 'select';
});
$('rematchBtn').addEventListener('click', () => startBattle(selected));
$('toRobotsBtn').addEventListener('click', () => {
  $('resultOverlay').classList.add('hidden');
  game.active = false;
  battleScreen.classList.add('hidden');
  selectScreen.classList.remove('hidden');
  mode = 'select';
  updateSelectUI();
});

window.addEventListener('resize', () => { if (mode === 'battle') resizeCanvas(); });

/* ================= MAIN LOOP ================= */
let last = performance.now();
function frame(ts) {
  const dt = Math.min(0.033, Math.max(0.001, (ts - last) / 1000));
  last = ts;
  const t = ts / 1000;

  if (mode === 'select') {
    drawPreview(t);
  } else if (mode === 'battle') {
    if (!game.paused && !game.over) update(dt);
    renderWorld();
    updateHud();
  }
  requestAnimationFrame(frame);
}

/* ================= BOOT ================= */
buildRoster();
requestAnimationFrame(frame);
