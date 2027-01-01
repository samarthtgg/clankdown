/* ================= BATTLE SETUP ================= */
function makeBot(def, x, y, angle, isPlayer) {
  return {
    def, x, y, angle, vx: 0, vy: 0, kx: 0, ky: 0,
    hp: def.hp, maxHp: def.hp, radius: def.radius,
    reload: 0, swingT: -1, swingHit: false,
    shieldOn: false, shieldMeter: 100, boostMeter: 100, boostT: 0,
    abilityCd: 0, overheatT: 0, whirlT: 0, whirlTick: 0, chargeT: 0,
    hitFlash: 0, isPlayer, chargeHit: false,
    windup: 0, windupMax: 1.2, windupCd: 0, stunT: 0
  };
}

function startBattle(key) {
  selected = key;
  const pdef = ROBOTS[key];
  game.player = makeBot(pdef, 600, 585, -Math.PI / 2, true);
  game.boss = makeBot(BOSS, 600, 195, Math.PI / 2, false);
  game.time = MATCH_TIME; game.elapsed = 0;
  game.over = false; game.paused = false; game.active = true; game.winner = null;
  game.floaters.length = 0; game.parts.length = 0; game.rings.length = 0; game.arcs.length = 0;
  game.shake = 0; game.shakeT = 0;

  input.x = 0; input.y = 0; input.attack = false; input.shield = false;
  joy.active = false; joy.x = 0; joy.y = 0;

  $('hudPName').textContent = pdef.name;
  $('hudBName').textContent = BOSS.name;
  $('weaponGlyph').textContent = pdef.glyph;
  $('pauseOverlay').classList.add('hidden');
  $('resultOverlay').classList.add('hidden');

  drawPortrait($('hudPlayerArt'), pdef);
  drawPortrait($('hudBossArt'), BOSS);

  selectScreen.classList.add('hidden');
  battleScreen.classList.remove('hidden');
  mode = 'battle';
  resizeCanvas();
  updateHud();
}

function drawPortrait(cv, def) {
  const c = cv.getContext('2d');
  const w = cv.width, h = cv.height;
  c.clearRect(0, 0, w, h);
  const R = def.radius;
  const reach = def.isBoss ? R * 2.6 : Math.max(R * 1.55, def.range * 0.64);
  const halfW = R + reach * 0.75 + 6;
  const halfH = Math.max(R * 1.25, reach * 0.7);
  const s = Math.min(w / (halfW * 2), h / (halfH * 2)) * 0.92;
  c.save();
  c.translate(w * 0.46, h * 0.55);
  c.scale(s, s);
  c.rotate(-0.5);
  paintBot(c, def, { def, radius: R, swingT: -1, hitFlash: 0, shieldOn: false, shieldMeter: 100, overheatT: 0, whirlT: 0, restSwing: def.isBoss ? 0.35 : -0.2 }, 0);
  c.restore();
}

/* ================= UPDATE ================= */
function opponent(b) { return b === game.player ? game.boss : game.player; }

function startSwing(b) {
  if (b.swingT >= 0 || b.reload > 0) return;
  b.swingT = 0; b.swingHit = false;
  b.reload = b.def.reload * ((b.overheatT > 0) ? 0.45 : 1);
  b.swingDir = b.angle;
}

function updateSwing(b, dt) {
  if (b.swingT >= 0) {
    b.swingT += dt;
    if (!b.swingHit && b.swingT >= 0.1) { b.swingHit = true; meleeHit(b); }
    if (b.swingT >= 0.34) b.swingT = -1;
  }
}

function meleeHit(b) {
  const tgt = opponent(b);
  const dx = tgt.x - b.x, dy = tgt.y - b.y;
  const d = Math.hypot(dx, dy);
  if (d > b.def.range + tgt.radius) return;
  const a = Math.atan2(dy, dx);
  if (Math.abs(normAngle(a - b.angle)) > b.def.arc / 2 + 0.14) return;
  applyHit(b, tgt, b.def.dmg, b.def.pushPx, a);
}

function applyHit(att, tgt, dmg, push, ang) {
  const blocked = tgt.shieldOn && tgt.shieldMeter > 0;
  let d = dmg, p = push;
  if (blocked) { d *= 0.15; p *= 0.15; }
  if (tgt.overheatT > 0) d *= 1.5;
  tgt.hp = Math.max(0, tgt.hp - d);
  tgt.kx += Math.cos(ang) * p;
  tgt.ky += Math.sin(ang) * p;
  tgt.hitFlash = 0.2;
  game.floaters.push({
    x: tgt.x + rand(-10, 10), y: tgt.y - tgt.radius - 16,
    text: '-' + Math.max(1, Math.round(d)), t: 0, dur: 0.9,
    color: blocked ? '#9fe2ff' : '#ffffff', size: blocked ? 20 : 28
  });
  sparks(tgt.x, tgt.y, ang, 0.9, blocked ? 4 : 9, blocked ? ['#9fe2ff', '#ffffff'] : ['#ffd45a', '#ff8a3c', '#ffffff'], 280);
  game.shake = Math.max(game.shake, blocked ? 3 : Math.min(13, dmg * 0.5));
  game.shakeT = 0.18;
  if (blocked) {
    game.rings.push({ x: tgt.x + Math.cos(ang) * tgt.radius * 0.95, y: tgt.y + Math.sin(ang) * tgt.radius * 0.95, r: 8, maxR: 46, t: 0, dur: 0.25, color: '#9fe2ff', thick: 5 });
  }
}

function integrate(b, dt) {
  b.kx *= Math.exp(-5.5 * dt);
  b.ky *= Math.exp(-5.5 * dt);
  b.x += (b.vx + b.kx) * dt;
  b.y += (b.vy + b.ky) * dt;
  const r = b.radius;
  const minX = ARENA.x + r, maxX = ARENA.x + ARENA.w - r;
  const minY = ARENA.y + r, maxY = ARENA.y + ARENA.h - r;
  if (b.x < minX) { b.x = minX; b.kx = 0; if (b.vx < 0) b.vx = 0; if (b.chargeT > 0) endCharge(b); }
  if (b.x > maxX) { b.x = maxX; b.kx = 0; if (b.vx > 0) b.vx = 0; if (b.chargeT > 0) endCharge(b); }
  if (b.y < minY) { b.y = minY; b.ky = 0; if (b.vy < 0) b.vy = 0; if (b.chargeT > 0) endCharge(b); }
  if (b.y > maxY) { b.y = maxY; b.ky = 0; if (b.vy > 0) b.vy = 0; if (b.chargeT > 0) endCharge(b); }
}

function endCharge(p) {
  p.chargeT = 0;
  p.vx *= 0.25; p.vy *= 0.25;
}

function hazardTick(b, dt) {
  let on = false;
  for (const g of GRATES) {
    if (Math.abs(b.x - g.x) < GRATE_INNER && Math.abs(b.y - g.y) < GRATE_INNER) { on = true; break; }
  }
  if (on) {
    b.hp = Math.max(0, b.hp - 14 * dt);
    if (Math.random() < dt * 14) {
      game.parts.push({ x: b.x + rand(-30, 30), y: b.y + rand(-24, 24), vx: rand(-30, 30), vy: rand(-150, -60), t: 0, dur: 0.5, color: Math.random() < 0.5 ? '#ff8a3c' : '#ffd45a', size: rand(2, 5) });
    }
  }
}

function tryBoost() {
  if (!game.active || game.paused || game.over) return;
  const p = game.player;
  if (p.boostMeter < 35 || p.boostT > 0 || p.chargeT > 0) return;
  p.boostMeter -= 35;
  p.boostT = 0.3;
  p.vx = Math.cos(p.angle) * p.def.speedPx * 2.7;
  p.vy = Math.sin(p.angle) * p.def.speedPx * 2.7;
  sparks(p.x - Math.cos(p.angle) * p.radius, p.y - Math.sin(p.angle) * p.radius, p.angle + Math.PI, 0.5, 8, ['#7fdcff', '#ffffff'], 220);
}

function tryAbility() {
  if (!game.active || game.paused || game.over) return;
  const p = game.player;
  if (p.abilityCd > 0 || p.chargeT > 0 || p.whirlT > 0) return;
  const type = p.def.ability;
  const b = game.boss;
  const cd = p.def.abilityCdMax || 8;

  if (type === 'slam') {
    p.abilityCd = cd;
    game.rings.push({ x: p.x, y: p.y, r: 24, maxR: 195, t: 0, dur: 0.42, color: '#5ff0e4', thick: 11 });
    game.shake = 13; game.shakeT = 0.3;
    sparks(p.x, p.y, 0, Math.PI, 22, ['#5ff0e4', '#ffffff', '#ffd45a'], 460);
    if (dist(p, b) < 195 + b.radius) {
      applyHit(p, b, 12, 580, Math.atan2(b.y - p.y, b.x - p.x));
    }
  } else if (type === 'overheat') {
    p.abilityCd = cd;
    p.overheatT = 4;
    game.rings.push({ x: p.x, y: p.y, r: p.radius, maxR: 96, t: 0, dur: 0.35, color: '#ff9a3c', thick: 7 });
  } else if (type === 'charge') {
    p.abilityCd = cd;
    p.chargeT = 0.6;
    p.chargeHit = false;
    sparks(p.x, p.y, p.angle + Math.PI, 0.6, 12, ['#ffd45a', '#ffffff'], 300);
  } else if (type === 'whirl') {
    p.abilityCd = cd;
    p.whirlT = 1.15;
    p.whirlTick = 0;
  }
}

function updatePlayer(p, dt) {
  const def = p.def;
  p.reload = Math.max(0, p.reload - dt);
  p.boostMeter = Math.min(100, p.boostMeter + 16 * dt);
  p.abilityCd = Math.max(0, p.abilityCd - dt);
  p.hitFlash = Math.max(0, p.hitFlash - dt);
  p.overheatT = Math.max(0, p.overheatT - dt);
  p.boostT = Math.max(0, p.boostT - dt);

  if (p.chargeT > 0) {
    p.chargeT -= dt;
    if (p.chargeT <= 0) endCharge(p);
  }
  if (p.whirlT > 0) {
    p.whirlT -= dt;
    p.whirlTick -= dt;
    if (p.whirlTick <= 0) {
      p.whirlTick = 0.2;
      const b = game.boss;
      if (dist(p, b) < 140 + b.radius) {
        applyHit(p, b, 13, 300, Math.atan2(b.y - p.y, b.x - p.x));
      }
    }
  }

  // shield
  const wantShield = input.shield && p.shieldMeter > 0 && p.chargeT <= 0 && p.whirlT <= 0;
  p.shieldOn = wantShield;
  if (p.shieldOn) p.shieldMeter = Math.max(0, p.shieldMeter - 42 * dt);
  else p.shieldMeter = Math.min(100, p.shieldMeter + 20 * dt);

  // movement
  let ix = input.x, iy = input.y;
  const m = Math.hypot(ix, iy);
  if (m > 1) { ix /= m; iy /= m; }
  let sp = def.speedPx;
  if (p.shieldOn) sp *= 0.5;
  if (p.whirlT > 0) sp *= 0.8;
  let desx = ix * sp, desy = iy * sp;
  let acc = 10;
  if (p.chargeT > 0) {
    desx = Math.cos(p.angle) * 640; desy = Math.sin(p.angle) * 640; acc = 30;
  } else if (p.boostT > 0) {
    desx = Math.cos(p.angle) * def.speedPx * 2.7; desy = Math.sin(p.angle) * def.speedPx * 2.7; acc = 30;
  }
  p.vx += (desx - p.vx) * Math.min(1, acc * dt);
  p.vy += (desy - p.vy) * Math.min(1, acc * dt);

  if (p.chargeT <= 0 && p.boostT <= 0 && p.whirlT <= 0) {
    const v = Math.hypot(p.vx, p.vy);
    if (v > 20) p.angle = turnToward(p.angle, Math.atan2(p.vy, p.vx), (p.shieldOn ? 3 : 8.5) * dt);
  }

  // attack
  if (input.attack && p.reload <= 0 && !p.shieldOn && p.whirlT <= 0 && p.chargeT <= 0) {
    startSwing(p);
  }
  updateSwing(p, dt);
  integrate(p, dt);
}

function updateBoss(b, dt) {
  const def = b.def;
  const p = game.player;
  b.reload = Math.max(0, b.reload - dt);
  b.hitFlash = Math.max(0, b.hitFlash - dt);
  b.windupCd = Math.max(0, b.windupCd - dt);

  if (b.stunT > 0) {
    b.stunT -= dt;
    b.vx *= 0.85; b.vy *= 0.85;
    integrate(b, dt);
    return;
  }

  if (b.windup > 0) {
    b.windup -= dt;
    b.vx *= 0.82; b.vy *= 0.82;
    const dx = p.x - b.x, dy = p.y - b.y;
    b.angle = turnToward(b.angle, Math.atan2(dy, dx), 2.2 * dt);
    if (b.windup <= 0) bossSlam(b);
    integrate(b, dt);
    return;
  }

  const dx = p.x - b.x, dy = p.y - b.y;
  const d = Math.hypot(dx, dy) || 1;

  if (b.windupCd <= 0 && d < 250) {
    b.windup = 1.4; b.windupMax = 1.4; b.windupCd = 5.0;
    return;
  }

  let tx = dx / d, ty = dy / d;
  // step off hot grates
  for (const g of GRATES) {
    if (Math.abs(b.x - g.x) < GRATE_INNER + 20 && Math.abs(b.y - g.y) < GRATE_INNER + 20) {
      const ox = b.x - g.x, oy = b.y - g.y;
      const ol = Math.hypot(ox, oy) || 1;
      tx += (ox / ol) * 1.4; ty += (oy / ol) * 1.4;
    }
  }
  const tl = Math.hypot(tx, ty) || 1;
  tx /= tl; ty /= tl;

  let want = 1;
  if (d < def.range - 6) want = 0.25;
  const sp = def.speedPx * want;
  b.vx += (tx * sp - b.vx) * Math.min(1, 7 * dt);
  b.vy += (ty * sp - b.vy) * Math.min(1, 7 * dt);
  b.angle = turnToward(b.angle, Math.atan2(dy, dx), 4.2 * dt);

  if (d < def.range + p.radius && b.reload <= 0) startSwing(b);
  updateSwing(b, dt);
  integrate(b, dt);
}

function bossSlam(b) {
  const SLAM_R = 190;
  game.rings.push({ x: b.x, y: b.y, r: 30, maxR: SLAM_R, t: 0, dur: 0.42, color: '#ff5a3c', thick: 12 });
  game.shake = 15; game.shakeT = 0.35;
  sparks(b.x, b.y, 0, Math.PI, 22, ['#ff5a3c', '#ffd45a', '#ffffff'], 480);
  const p = game.player;
  if (dist(b, p) < SLAM_R + p.radius) {
    applyHit(b, p, 18, 620, Math.atan2(p.y - b.y, p.x - b.x));
  }
  b.windup = 0; b.stunT = 0.9;
  b.reload = Math.max(b.reload, 0.8);
}

function separate(a, b) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || 0.001;
  const minD = a.radius + b.radius;
  if (d < minD) {
    const push = (minD - d) * 0.5;
    const nx = dx / d, ny = dy / d;
    a.x -= nx * push; a.y -= ny * push;
    b.x += nx * push; b.y += ny * push;
    clampInside(a); clampInside(b);
  }
}
function clampInside(b) {
  const r = b.radius;
  b.x = clamp(b.x, ARENA.x + r, ARENA.x + ARENA.w - r);
  b.y = clamp(b.y, ARENA.y + r, ARENA.y + ARENA.h - r);
}

function updateFx(dt) {
  for (let i = game.floaters.length - 1; i >= 0; i--) {
    const f = game.floaters[i]; f.t += dt; if (f.t >= f.dur) game.floaters.splice(i, 1);
  }
  for (let i = game.parts.length - 1; i >= 0; i--) {
    const p = game.parts[i]; p.t += dt;
    if (p.t >= p.dur) { game.parts.splice(i, 1); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= Math.exp(-3 * dt); p.vy *= Math.exp(-3 * dt);
  }
  for (let i = game.rings.length - 1; i >= 0; i--) {
    const r = game.rings[i]; r.t += dt; if (r.t >= r.dur) game.rings.splice(i, 1);
  }
  if (game.shakeT > 0) { game.shakeT -= dt; if (game.shakeT <= 0) game.shake = 0; }
}

function gatherInput() {
  const k = input.keys;
  let kx = 0, ky = 0;
  if (k.has('KeyA') || k.has('ArrowLeft')) kx -= 1;
  if (k.has('KeyD') || k.has('ArrowRight')) kx += 1;
  if (k.has('KeyW') || k.has('ArrowUp')) ky -= 1;
  if (k.has('KeyS') || k.has('ArrowDown')) ky += 1;
  if (joy.active) {
    input.x = joy.x; input.y = joy.y;
  } else {
    input.x = kx; input.y = ky;
  }
  input.attack = joy.attack || k.has('Space') || k.has('KeyJ');
  input.shield = joy.shield || k.has('KeyL');
}

function update(dt) {
  game.elapsed += dt;
  game.time -= dt;
  gatherInput();

  const p = game.player, b = game.boss;
  updatePlayer(p, dt);
  updateBoss(b, dt);
  separate(p, b);
  clampInside(p); clampInside(b);

  // charge collision
  if (p.chargeT > 0 && !p.chargeHit && dist(p, b) < p.radius + b.radius + 8) {
    p.chargeHit = true;
    applyHit(p, b, 16, 720, p.angle);
    endCharge(p);
    p.vx = 0; p.vy = 0;
    game.shake = 12; game.shakeT = 0.25;
  }
  // push hurt bots apart a little extra
  if (b.hp <= 0 || p.hp <= 0) { /* handled below */ }

  hazardTick(p, dt);
  hazardTick(b, dt);
  updateFx(dt);

  if (b.hp <= 0) endMatch(true);
  else if (p.hp <= 0) endMatch(false, 'Your bot is wrecked. Try a different robot or use your shield.');
  else if (game.time <= 0) endMatch(false, 'Time ran out. The boss is still standing.');
}

function endMatch(win, why) {
  if (game.over) return;
  game.over = true; game.active = false; game.winner = win;
  if (win) {
    trophies += 1;
    try { localStorage.setItem('clankdown_trophies', String(trophies)); } catch (e) { /* ignore */ }
    const el = $('trophyCount'); if (el) el.textContent = String(trophies);
    $('resTitle').textContent = 'VICTORY';
    $('resTitle').className = 'win';
    $('resText').textContent = 'Kissing Gate is down. You earned 1 trophy. Time: ' + Math.round(game.elapsed) + ' s.';
  } else {
    $('resTitle').textContent = 'WRECKED';
    $('resTitle').className = 'lose';
    $('resText').textContent = why || 'Your bot is wrecked.';
  }
  $('resultOverlay').classList.remove('hidden');
}

function togglePause(force) {
  if (!game.active && !game.paused) return;
  game.paused = (force !== undefined) ? force : !game.paused;
  $('pauseOverlay').classList.toggle('hidden', !game.paused);
}
