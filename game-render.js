'use strict';
/* ================= RENDER ================= */
const view = { dpr: 1, cw: 800, ch: 600, scale: 1, ox: 0, oy: 0 };

function resizeCanvas() {
  const rect = battleScreen.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const cw = Math.max(1, rect.width), ch = Math.max(1, rect.height);
  canvas.width = Math.round(cw * dpr);
  canvas.height = Math.round(ch * dpr);
  view.dpr = dpr; view.cw = cw; view.ch = ch;
  const s = Math.min(cw / WORLD.w, ch / WORLD.h);
  view.scale = s;
  view.ox = (cw - WORLD.w * s) / 2;
  view.oy = (ch - WORLD.h * s) / 2;
}

function drawArena(t) {
  // backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, WORLD.h);
  bg.addColorStop(0, '#111c21');
  bg.addColorStop(1, '#070b0d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, WORLD.w, WORLD.h);

  // warm glow spots on the workshop walls
  const glows = [[120, 60, 240, 'rgba(255,150,60,.10)'], [1080, 50, 260, 'rgba(255,90,60,.09)'], [600, 10, 320, 'rgba(80,220,210,.07)']];
  for (const [gx, gy, gr, col] of glows) {
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    g.addColorStop(0, col); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, WORLD.w, 220);
  }

  // rails (hazard stripe wall)
  const wall = 26;
  const rx = ARENA.x - wall, ry = ARENA.y - wall, rw = ARENA.w + wall * 2, rh = ARENA.h + wall * 2;
  ctx.save();
  rr(ctx, rx, ry, rw, rh, 28); ctx.clip();
  ctx.fillStyle = '#161d21'; ctx.fillRect(rx, ry, rw, rh);
  ctx.strokeStyle = '#e3b41c'; ctx.lineWidth = 16;
  for (let i = -rh; i < rw + rh; i += 48) {
    ctx.beginPath(); ctx.moveTo(rx + i, ry); ctx.lineTo(rx + i - rh, ry + rh); ctx.stroke();
  }
  // darken wall edge
  ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.fillRect(rx, ry, rw, rh);
  // red corner lamps
  for (const [lx, ly] of [[rx + 30, ry + 26], [rx + rw - 30, ry + 26], [rx + 30, ry + rh - 26], [rx + rw - 30, ry + rh - 26]]) {
    const g = ctx.createRadialGradient(lx, ly, 2, lx, ly, 60);
    g.addColorStop(0, 'rgba(255,70,50,.95)'); g.addColorStop(1, 'rgba(255,70,50,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, 60, 0, TAU); ctx.fill();
  }
  ctx.restore();

  // floor plate
  const fg = ctx.createLinearGradient(0, ARENA.y, 0, ARENA.y + ARENA.h);
  fg.addColorStop(0, '#3d464b');
  fg.addColorStop(0.45, '#2c3439');
  fg.addColorStop(1, '#222a2e');
  ctx.fillStyle = fg;
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);

  // panel grid
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(0,0,0,.35)';
  ctx.beginPath();
  for (let x = ARENA.x + 88; x < ARENA.x + ARENA.w; x += 88) { ctx.moveTo(x, ARENA.y); ctx.lineTo(x, ARENA.y + ARENA.h); }
  for (let y = ARENA.y + 78; y < ARENA.y + ARENA.h; y += 78) { ctx.moveTo(ARENA.x, y); ctx.lineTo(ARENA.x + ARENA.w, y); }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,.045)';
  ctx.beginPath();
  for (let x = ARENA.x + 90; x < ARENA.x + ARENA.w; x += 88) { ctx.moveTo(x, ARENA.y); ctx.lineTo(x, ARENA.y + ARENA.h); }
  for (let y = ARENA.y + 80; y < ARENA.y + ARENA.h; y += 78) { ctx.moveTo(ARENA.x, y); ctx.lineTo(ARENA.x + ARENA.w, y); }
  ctx.stroke();

  // scuffs and oil stains
  ctx.fillStyle = 'rgba(0,0,0,.16)';
  for (const [sx, sy, sw, sh] of [[420, 480, 130, 50], [700, 180, 150, 60], [200, 330, 110, 44], [900, 420, 120, 48]]) {
    ctx.beginPath(); ctx.ellipse(sx, sy, sw / 2, sh / 2, 0.25, 0, TAU); ctx.fill();
  }

  // center ring
  ctx.strokeStyle = 'rgba(227,180,28,.35)'; ctx.lineWidth = 5; ctx.setLineDash([26, 18]);
  ctx.beginPath(); ctx.arc(WORLD.w / 2, WORLD.h / 2, 120, 0, TAU); ctx.stroke();
  ctx.setLineDash([]);

  // inner edge line
  ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 3;
  ctx.strokeRect(ARENA.x + 1.5, ARENA.y + 1.5, ARENA.w - 3, ARENA.h - 3);
  ctx.strokeStyle = 'rgba(0,0,0,.6)'; ctx.lineWidth = 5;
  ctx.strokeRect(rx + 1.5, ry + 1.5, rw - 3, rh - 3);

  // grates
  for (const g of GRATES) {
    ctx.save();
    ctx.translate(g.x, g.y);
    // yellow dashed ring
    ctx.lineWidth = 14; ctx.strokeStyle = '#e3b41c';
    ctx.setLineDash([24, 18]); ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.arc(0, 0, GRATE_OUTER, t * 0.35, t * 0.35 + TAU); ctx.stroke();
    ctx.setLineDash([]);
    // plate
    const pg = ctx.createLinearGradient(0, -44, 0, 44);
    pg.addColorStop(0, '#5e686d'); pg.addColorStop(1, '#30383c');
    ctx.fillStyle = pg;
    rr(ctx, -GRATE_INNER, -GRATE_INNER, GRATE_INNER * 2, GRATE_INNER * 2, 8); ctx.fill();
    // hot glow
    const pulse = 0.5 + 0.5 * Math.sin(t * 4 + g.x * 0.013);
    const rg = ctx.createRadialGradient(0, 0, 3, 0, 0, GRATE_INNER);
    rg.addColorStop(0, `rgba(255,90,30,${0.45 + 0.4 * pulse})`);
    rg.addColorStop(1, 'rgba(255,60,20,0.03)');
    ctx.fillStyle = rg;
    rr(ctx, -GRATE_INNER + 4, -GRATE_INNER + 4, GRATE_INNER * 2 - 8, GRATE_INNER * 2 - 8, 6); ctx.fill();
    // bars
    ctx.strokeStyle = '#1c2226'; ctx.lineWidth = 5;
    for (let y = -28; y <= 28; y += 18) {
      ctx.beginPath(); ctx.moveTo(-GRATE_INNER + 6, y); ctx.lineTo(GRATE_INNER - 6, y); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(0,0,0,.55)'; ctx.lineWidth = 3;
    rr(ctx, -GRATE_INNER, -GRATE_INNER, GRATE_INNER * 2, GRATE_INNER * 2, 8); ctx.stroke();
    ctx.restore();
  }
}

function drawBotWorld(b, t) {
  const R = b.radius;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,.42)';
  ctx.beginPath(); ctx.ellipse(b.x + 7, b.y + 12, R * 1.45, R * 1.18, 0, 0, TAU); ctx.fill();
  // team ring
  ctx.save();
  ctx.strokeStyle = b.isPlayer ? 'rgba(47,208,198,.65)' : 'rgba(255,86,70,.6)';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(b.x, b.y + R * 0.5, R * 1.5, R * 0.95, 0, 0, TAU); ctx.stroke();
  ctx.restore();

  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.rotate(b.angle);
  paintBot(ctx, b.def, b, t);
  ctx.restore();
}

function drawSlashes() {
  for (const s of game.arcs) {
    const b = s.bot;
    const k = clamp(s.t / s.dur, 0, 1);
    const a = Math.sin(k * Math.PI);
    const p = b.def;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.angle);
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = p.color;
    ctx.lineWidth = 14;
    ctx.lineCap = 'round';
    ctx.shadowColor = p.color; ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(0, 0, p.range * 0.82, -p.arc / 2, p.arc / 2);
    ctx.stroke();
    ctx.restore();
  }
}

function drawFloaters() {
  for (const f of game.floaters) {
    const k = f.t / f.dur;
    ctx.save();
    ctx.globalAlpha = 1 - Math.max(0, k - 0.55) / 0.45;
    ctx.font = `900 ${f.size}px "Arial Black", Impact, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(0,0,0,.85)';
    const y = f.y - k * 46;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, y);
    ctx.restore();
  }
}

function drawBossWindup(b) {
  if (b.windup <= 0) return;
  const cx = b.x, cy = b.y - b.radius - 46;
  const r = 34;
  const frac = clamp(b.windup / b.windupMax, 0, 1);
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = 'rgba(10,14,16,.82)';
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.fill();
  // red remaining arc
  ctx.strokeStyle = '#ff4a3a'; ctx.lineWidth = 6; ctx.lineCap = 'butt';
  ctx.beginPath(); ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + TAU * frac); ctx.stroke();
  // ring outline
  ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
  // countdown
  ctx.fillStyle = '#ffffff';
  ctx.font = '900 26px "Arial Black", Impact, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(Math.max(0, b.windup).toFixed(1), 0, 2);
  ctx.restore();

  // shockwave warning ring on the floor
  ctx.save();
  ctx.strokeStyle = `rgba(255,80,60,${0.25 + 0.25 * Math.sin(game.elapsed * 18)})`;
  ctx.lineWidth = 5;
  ctx.setLineDash([18, 14]);
  ctx.beginPath(); ctx.arc(b.x, b.y, 190, 0, TAU); ctx.stroke();
  ctx.restore();
}

function renderWorld() {
  const { dpr, cw, ch, scale, ox, oy } = view;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cw, ch);
  ctx.fillStyle = '#070b0d';
  ctx.fillRect(0, 0, cw, ch);

  let sx = 0, sy = 0;
  if (game.shake > 0 && game.shakeT > 0) { sx = rand(-1, 1) * game.shake; sy = rand(-1, 1) * game.shake; }

  ctx.save();
  ctx.translate(ox + sx, oy + sy);
  ctx.scale(scale, scale);

  const t = game.elapsed;
  drawArena(t);

  // bots
  drawBotWorld(game.boss, t);
  drawBotWorld(game.player, t);

  // ring effects
  for (const r of game.rings) {
    const k = clamp(r.t / r.dur, 0, 1);
    const rad = lerp(r.r, r.maxR, 1 - Math.pow(1 - k, 2));
    ctx.save();
    ctx.globalAlpha = 1 - k;
    ctx.strokeStyle = r.color;
    ctx.lineWidth = r.thick || 8;
    ctx.beginPath(); ctx.arc(r.x, r.y, rad, 0, TAU); ctx.stroke();
    ctx.restore();
  }

  // damage numbers
  for (const f of game.floaters) {
    const k = f.t / f.dur;
    ctx.save();
    ctx.globalAlpha = 1 - Math.max(0, k - 0.55) / 0.45;
    ctx.font = `900 ${f.size}px "Arial Black", Impact, sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 6;
    ctx.strokeStyle = 'rgba(0,0,0,.85)';
    const y = f.y - k * 46;
    ctx.strokeText(f.text, f.x, y);
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, y);
    ctx.restore();
  }

  // sparks
  for (const p of game.parts) {
    const k = p.t / p.dur;
    ctx.globalAlpha = 1 - k;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1 - k * 0.6), 0, TAU); ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawBossWindup(game.boss);

  // hot-grate shading over bots is drawn before bots, skip

  ctx.restore();
}

/* ================= HUD ================= */
