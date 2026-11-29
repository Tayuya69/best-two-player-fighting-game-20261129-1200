// Ember Clash — everything the player sees, drawn on one canvas: the forge
// stage, the two fighters as vector silhouettes, health bars, timer, sparks,
// shockwaves and the title / round / K.O. overlays. No images, no fonts
// beyond the system stack: every shape is code.

import { FLOOR_Y, STAGE, VIEW } from './config.js';
import { PHASE } from './world.js';
import { STATE } from './fighters.js';

const FONT = '"Trebuchet MS", "Segoe UI", Verdana, sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function bar(ctx, x, y, w, h, frac, color, dark, flip) {
  ctx.fillStyle = '#101018';
  roundRect(ctx, x - 2, y - 2, w + 4, h + 4, 5);
  ctx.fill();
  ctx.fillStyle = dark;
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  const filled = Math.max(0, Math.min(1, frac)) * w;
  ctx.fillStyle = color;
  if (filled > 0) {
    if (flip) roundRect(ctx, x + w - filled, y, filled, h, 4);
    else roundRect(ctx, x, y, filled, h, 4);
    ctx.fill();
  }
  // Drain flash: a pale segment shows where the bar just lost health.
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  const ghost = Math.max(0, filled - 6);
  if (flip) ctx.fillRect(x + w - filled, y + 2, 4, h - 4);
  else ctx.fillRect(x + filled - 4, y + 2, 4, h - 4);
}

export function drawStage(ctx, world) {
  const t = world.phaseTime;
  // Dusk sky over the forge.
  const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
  sky.addColorStop(0, '#1a1030');
  sky.addColorStop(0.55, '#3a1c33');
  sky.addColorStop(0.8, '#57231f');
  sky.addColorStop(1, '#241016');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);

  // Far silhouettes: chimney stacks and a cooling tower.
  ctx.fillStyle = '#221428';
  ctx.fillRect(60, 180, 46, 320);
  ctx.fillRect(150, 240, 34, 260);
  ctx.fillRect(1080, 200, 52, 300);
  ctx.fillRect(1160, 260, 30, 240);
  ctx.fillStyle = '#2c1a30';
  ctx.beginPath();
  ctx.arc(700, 470, 150, Math.PI, 0);
  ctx.fill();

  // The forge's glow: a lava channel behind the fighters.
  const glow = ctx.createRadialGradient(640, 560, 40, 640, 560, 520);
  glow.addColorStop(0, 'rgba(255,120,30,0.55)');
  glow.addColorStop(0.5, 'rgba(200,60,20,0.22)');
  glow.addColorStop(1, 'rgba(200,60,20,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 240, VIEW.width, 420);

  // Anvil and hanging chains, still enough to read as a smithy.
  ctx.fillStyle = '#191019';
  ctx.fillRect(560, 470, 160, 26);
  ctx.beginPath();
  ctx.moveTo(580, 496); ctx.lineTo(700, 496); ctx.lineTo(688, 540); ctx.lineTo(592, 540); ctx.closePath();
  ctx.fill();
  ctx.fillRect(596, 540, 88, 60);
  ctx.fillStyle = '#241420';
  for (const cx of [120, 1160]) {
    for (let y = 60; y < 420; y += 34) {
      ctx.beginPath();
      ctx.arc(cx, y, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Floor: dark stone slabs with a hot seam.
  ctx.fillStyle = '#33222b';
  ctx.fillRect(0, FLOOR_Y, VIEW.width, VIEW.height - FLOOR_Y);
  ctx.fillStyle = '#241722';
  for (let x = 0; x < VIEW.width; x += 160) ctx.fillRect(x, FLOOR_Y, 3, VIEW.height - FLOOR_Y);
  ctx.fillStyle = '#ff7a2a';
  ctx.fillRect(0, FLOOR_Y - 2, VIEW.width, 3);
  ctx.fillStyle = 'rgba(255,122,42,0.25)';
  ctx.fillRect(0, FLOOR_Y + 1, VIEW.width, 6);
}

function drawFighter(ctx, f, world) {
  const x = f.x;
  const top = f.y - f.height;
  const w = f.width;
  const h = f.height;
  const dir = f.facing;
  const cx = x + w / 2;
  const bob = f.state === STATE.WALK ? Math.sin(f.walkPhase) * 3 : 0;
  const crouch = f.state === STATE.CROUCH || f.state === STATE.BLOCK;
  const ko = f.state === STATE.KO;
  const win = f.state === STATE.WIN;

  ctx.save();
  if (ko) {
    // Lying flat, knocked out.
    ctx.translate(x + (dir === 1 ? 0 : w), f.y - 14);
    ctx.rotate(dir === 1 ? 0.12 : -0.12);
    ctx.translate(-(dir === 1 ? 0 : w), -(f.y - 14));
  }

  // Soft shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.ellipse(cx, FLOOR_Y + 12, w * 0.7, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Hit flash: the body turns white for a frame when struck.
  const flash = f.state === STATE.HIT && f.stateTime < 4;
  const body = flash ? '#ffffff' : f.def.color;
  const dark = flash ? '#dddddd' : f.def.dark;
  const glow = f.def.glow;

  // Legs.
  ctx.fillStyle = dark;
  const legSpread = f.state === STATE.WALK ? Math.sin(f.walkPhase) * 8 : 6;
  ctx.fillRect(cx - 14 - legSpread * 0.4, f.y - 52 - bob, 12, 52);
  ctx.fillRect(cx + 2 + legSpread * 0.4, f.y - 52 - bob, 12, 52);
  // Boots.
  ctx.fillStyle = '#171019';
  ctx.fillRect(cx - 16 - legSpread * 0.4, f.y - 12, 16, 12);
  ctx.fillRect(cx + 2 + legSpread * 0.4, f.y - 12, 16, 12);

  // Torso: Bram is broad-shouldered, Nyx is slim with a sash.
  ctx.fillStyle = body;
  if (f.def.id === 'bram') {
    ctx.beginPath();
    ctx.moveTo(cx - 26, f.y - 52 - bob);
    ctx.lineTo(cx + 26, f.y - 52 - bob);
    ctx.lineTo(cx + 20, top + 34 - bob);
    ctx.lineTo(cx - 20, top + 34 - bob);
    ctx.closePath();
    ctx.fill();
    // Apron straps.
    ctx.fillStyle = dark;
    ctx.fillRect(cx - 18, top + 36 - bob, 8, 34);
    ctx.fillRect(cx + 10, top + 36 - bob, 8, 34);
  } else {
    ctx.beginPath();
    ctx.moveTo(cx - 16, f.y - 52 - bob);
    ctx.lineTo(cx + 16, f.y - 52 - bob);
    ctx.lineTo(cx + 12, top + 30 - bob);
    ctx.lineTo(cx - 12, top + 30 - bob);
    ctx.closePath();
    ctx.fill();
    // Sash.
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 16, f.y - 76 - bob, 32, 7);
  }

  // Head with a distinct silhouette: Bram's horned helm, Nyx's topknot.
  const headY = top + 16 - bob;
  ctx.fillStyle = '#f2c79b';
  ctx.beginPath();
  ctx.arc(cx, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  if (f.def.id === 'bram') {
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(cx, headY - 3, 16, Math.PI, 0);
    ctx.fill();
    // Horns.
    ctx.fillStyle = '#d8c49a';
    ctx.beginPath();
    ctx.moveTo(cx - 15, headY - 8); ctx.lineTo(cx - 30, headY - 26); ctx.lineTo(cx - 10, headY - 16); ctx.closePath();
    ctx.moveTo(cx + 15, headY - 8); ctx.lineTo(cx + 30, headY - 26); ctx.lineTo(cx + 10, headY - 16); ctx.closePath();
    ctx.fill();
    // Beard.
    ctx.fillStyle = '#7a4a22';
    ctx.beginPath();
    ctx.moveTo(cx - 10, headY + 6); ctx.lineTo(cx + 10, headY + 6); ctx.lineTo(cx, headY + 26); ctx.closePath();
    ctx.fill();
  } else {
    ctx.fillStyle = '#1c1030';
    ctx.beginPath();
    ctx.arc(cx, headY - 4, 15, Math.PI, 0);
    ctx.fill();
    ctx.fillRect(cx - 4, headY - 30, 8, 18);
    ctx.beginPath();
    ctx.arc(cx, headY - 32, 6, 0, Math.PI * 2);
    ctx.fill();
    // Headband tails.
    ctx.fillStyle = glow;
    ctx.fillRect(cx - 16, headY - 8, 32, 4);
    ctx.beginPath();
    ctx.moveTo(cx - 14, headY - 4); ctx.lineTo(cx - 30, headY + 14); ctx.lineTo(cx - 8, headY + 8); ctx.closePath();
    ctx.fill();
  }
  // Eyes, always looking toward the foe.
  ctx.fillStyle = '#14101c';
  ctx.beginPath();
  ctx.arc(cx + dir * 6, headY - 1, 2.5, 0, Math.PI * 2);
  ctx.fill();

  // Arms and weapon, posed by state.
  const armY = top + 48 - bob;
  const reach = f.state === STATE.ATTACK && f.attack
    ? f.attack === 'heavy' ? 46 : f.attack === 'light' ? 26 : 20
    : 8;
  ctx.fillStyle = body;
  const frontArmX = cx + dir * (14 + reach * 0.4);
  ctx.fillRect(Math.min(cx, frontArmX) - 5, armY, Math.abs(frontArmX - cx) + 10, 10);
  // Back arm.
  ctx.fillRect(cx - dir * 20 - 5, armY + 4, 16, 9);

  // Weapon in the front hand.
  const wx = frontArmX + dir * 8;
  const wy = armY + 5;
  if (f.def.weapon === 'hammer') {
    ctx.strokeStyle = '#6b4a2a';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + dir * 6, wy - 44);
    ctx.stroke();
    ctx.fillStyle = '#3a3a44';
    ctx.fillRect(wx + dir * 6 - 20, wy - 58, 40, 18);
    ctx.fillStyle = glow;
    ctx.fillRect(wx + dir * 6 - 20, wy - 58, 40, 4);
  } else {
    // Twin curved blades.
    ctx.strokeStyle = '#dfe8ff';
    ctx.lineWidth = 4;
    for (const off of [-6, 6]) {
      ctx.beginPath();
      ctx.moveTo(wx, wy + off);
      ctx.quadraticCurveTo(wx + dir * 34, wy + off - 16, wx + dir * 48, wy + off + 4);
      ctx.stroke();
    }
    ctx.strokeStyle = glow;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(wx, wy - 6);
    ctx.quadraticCurveTo(wx + dir * 34, wy - 22, wx + dir * 48, wy - 2);
    ctx.stroke();
  }

  // Block shield shimmer.
  if (f.state === STATE.BLOCK) {
    ctx.fillStyle = 'rgba(159,216,255,0.30)';
    ctx.beginPath();
    ctx.arc(cx + dir * 30, f.y - h * 0.5, 44, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.lineTo(cx + dir * 30, f.y - h * 0.5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(190,230,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx + dir * 30, f.y - h * 0.5, 44, -Math.PI / 2.4, Math.PI / 2.4);
    ctx.stroke();
  }

  // Winner pose: arm raised, glow behind.
  if (win) {
    ctx.fillStyle = 'rgba(255,200,90,0.25)';
    ctx.beginPath();
    ctx.arc(cx, f.y - h * 0.6, 90, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawProjectiles(ctx, world) {
  for (const p of world.projectiles) {
    const grad = ctx.createRadialGradient(p.x, p.y, 2, p.x, p.y, 26);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.35, p.color);
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = p.core;
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 16, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawSparks(ctx, world) {
  for (const s of world.sparks) {
    ctx.globalAlpha = Math.max(0, s.life / s.maxLife);
    ctx.fillStyle = s.color;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const w of world.shockwaves) {
    ctx.globalAlpha = Math.max(0, w.life / 14);
    ctx.strokeStyle = '#ffd27a';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(w.x, w.y, w.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawHud(ctx, world) {
  // Health bars, names, round pips and the timer.
  ctx.textBaseline = 'alphabetic';
  ctx.font = `bold 26px ${FONT}`;
  ctx.fillStyle = '#f5ead6';
  ctx.textAlign = 'left';
  ctx.fillText('BRAM', 70, 52);
  ctx.textAlign = 'right';
  ctx.fillText('NYX', 1210, 52);

  bar(ctx, 70, 60, 460, 22, world.p1.hp / world.p1.maxHp, '#ff5a2a', '#5e1a08', false);
  bar(ctx, 750, 60, 460, 22, world.p2.hp / world.p2.maxHp, '#2fd4c4', '#0a3d3a', true);

  // Meter bars (special charges as you land hits).
  bar(ctx, 70, 88, 460, 8, world.p1.meter / 100, '#ffb347', '#3a2408', false);
  bar(ctx, 750, 88, 460, 8, world.p2.meter / 100, '#b8fff4', '#0a2e2a', true);
  ctx.font = `12px ${FONT}`;
  ctx.fillStyle = '#cbb89a';
  ctx.textAlign = 'left';
  ctx.fillText('SPECIAL METER', 70, 112);
  ctx.textAlign = 'right';
  ctx.fillText('SPECIAL METER', 1210, 112);

  // Round pips.
  for (let i = 0; i < 2; i += 1) {
    ctx.fillStyle = i < world.p1.roundsWon ? '#ffb347' : '#3a2a22';
    ctx.beginPath(); ctx.arc(96 + i * 26, 132, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = i < world.p2.roundsWon ? '#b8fff4' : '#22343a';
    ctx.beginPath(); ctx.arc(1184 - i * 26, 132, 8, 0, Math.PI * 2); ctx.fill();
  }

  // Timer in the middle.
  ctx.fillStyle = '#101018';
  roundRect(ctx, 590, 44, 100, 56, 8);
  ctx.fill();
  ctx.strokeStyle = '#ffb347';
  ctx.lineWidth = 2;
  roundRect(ctx, 590, 44, 100, 56, 8);
  ctx.stroke();
  ctx.fillStyle = world.timeLeft <= 10 ? '#ff5a4a' : '#f5ead6';
  ctx.font = `bold 40px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillText(String(world.timeLeft), 640, 88);

  // Controls reminder along the bottom.
  ctx.font = `15px ${FONT}`;
  ctx.fillStyle = 'rgba(245,234,214,0.75)';
  ctx.textAlign = 'center';
  ctx.fillText('P1 — A/D move · W jump · S block · F light · G heavy · H special      P2 — ←/→ move · ↑ jump · ↓ block · , light · . heavy · / special      M mute', 640, 700);
}

function drawTitle(ctx, world) {
  ctx.fillStyle = 'rgba(10,6,16,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffb347';
  ctx.font = `bold 84px ${FONT}`;
  ctx.fillText('EMBER CLASH', 640, 190);
  ctx.fillStyle = '#f5ead6';
  ctx.font = `bold 30px ${FONT}`;
  ctx.fillText('— Twin Forge Duel —', 640, 238);
  ctx.font = `20px ${FONT}`;
  ctx.fillStyle = '#e8d9bd';
  ctx.fillText('Two smiths. One anvil. Best of three rounds — first to two round wins takes the forge.', 640, 290);

  // Fighter cards.
  for (const [i, f] of [world.p1, world.p2].entries()) {
    const cx = i === 0 ? 400 : 880;
    ctx.fillStyle = 'rgba(16,10,20,0.72)';
    roundRect(ctx, cx - 190, 330, 380, 190, 14);
    ctx.fill();
    ctx.strokeStyle = f.def.color;
    ctx.lineWidth = 3;
    roundRect(ctx, cx - 190, 330, 380, 190, 14);
    ctx.stroke();
    ctx.fillStyle = f.def.color;
    ctx.font = `bold 34px ${FONT}`;
    ctx.fillText(f.def.name, cx, 384);
    ctx.fillStyle = '#f5ead6';
    ctx.font = `20px ${FONT}`;
    ctx.fillText(f.def.title, cx, 416);
    ctx.fillStyle = '#cbb89a';
    ctx.font = `16px ${FONT}`;
    if (i === 0) {
      ctx.fillText('A/D move · W jump · S block', cx, 452);
      ctx.fillText('F light · G heavy · H ember bolt', cx, 478);
    } else {
      ctx.fillText('←/→ move · ↑ jump · ↓ block', cx, 452);
      ctx.fillText(', light · . heavy · / gale slash', cx, 478);
    }
  }
  const blink = Math.floor(world.phaseTime / 30) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 24px ${FONT}`;
    ctx.fillText('CLICK OR PRESS ENTER TO FIGHT', 640, 580);
  }
  ctx.fillStyle = '#cbb89a';
  ctx.font = `15px ${FONT}`;
  ctx.fillText('No downloads, no accounts — just two players, one keyboard. First to 2 rounds wins.', 640, 622);
}

function drawAnnounce(ctx, world) {
  if (world.announceTime <= 0 || !world.announce) return;
  const scale = world.phase === PHASE.INTRO ? 1 + Math.max(0, 30 - world.phaseTime) * 0.01 : 1;
  ctx.save();
  ctx.translate(640, 300);
  ctx.scale(scale, scale);
  ctx.textAlign = 'center';
  ctx.font = `bold 72px ${FONT}`;
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(10,6,16,0.9)';
  ctx.strokeText(world.announce, 0, 0);
  ctx.fillStyle = world.announce.includes('K.O.') ? '#ffdf6b' : '#ffffff';
  ctx.fillText(world.announce, 0, 0);
  ctx.restore();
}

function drawMatchEnd(ctx, world) {
  ctx.fillStyle = 'rgba(10,6,16,0.6)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffdf6b';
  ctx.font = `bold 64px ${FONT}`;
  ctx.fillText(world.announce, 640, 300);
  ctx.fillStyle = '#f5ead6';
  ctx.font = `24px ${FONT}`;
  ctx.fillText(`Rounds — Bram ${world.p1.roundsWon} : ${world.p2.roundsWon} Nyx`, 640, 350);
  const blink = Math.floor(world.phaseTime / 30) % 2 === 0;
  if (blink) {
    ctx.fillStyle = '#ffffff';
    ctx.font = `bold 22px ${FONT}`;
    ctx.fillText('CLICK OR PRESS ENTER FOR A REMATCH', 640, 420);
  }
}

export function render(ctx, world) {
  drawStage(ctx, world);
  drawProjectiles(ctx, world);
  drawFighter(ctx, world.p1, world);
  drawFighter(ctx, world.p2, world);
  drawSparks(ctx, world);
  drawHud(ctx, world);
  drawAnnounce(ctx, world);
  if (world.phase === PHASE.TITLE) drawTitle(ctx, world);
  if (world.phase === PHASE.MATCH_END) drawMatchEnd(ctx, world);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255,255,255,${world.flash / 10})`;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  }
}
