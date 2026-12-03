// Merapi Ascent GP — pseudo-3D renderer (plain canvas 2D, no libraries).
const Render = {
  canvas: null,
  ctx: null,
  width: 1280,
  height: 720,
  init(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  },
  resize(w, h) {
    this.width = w;
    this.height = h;
  },
  hexRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  },
  mix(a, b, t) {
    const ra = this.hexRgb(a);
    const rb = this.hexRgb(b);
    return 'rgb(' + Math.round(ra[0] + (rb[0] - ra[0]) * t) + ',' + Math.round(ra[1] + (rb[1] - ra[1]) * t) + ',' + Math.round(ra[2] + (rb[2] - ra[2]) * t) + ')';
  },
  fogged(hex, fog) {
    return this.mix(hex, CFG.palette.fog, 1 - fog);
  },
  project(p, cameraX, cameraY, cameraZ, cameraDepth, width, height, roadWidth) {
    p.camera.x = (p.world.x || 0) - cameraX;
    p.camera.y = (p.world.y || 0) - cameraY;
    p.camera.z = (p.world.z || 0) - cameraZ;
    p.screen.scale = cameraDepth / p.camera.z;
    p.screen.x = Math.round((width / 2) + (p.screen.scale * p.camera.x * width / 2));
    p.screen.y = Math.round((height / 2) - (p.screen.scale * p.camera.y * height / 2));
    p.screen.w = Math.round((p.screen.scale * roadWidth * width / 2));
  },
  polygon(x1, y1, x2, y2, x3, y3, x4, y4, color) {
    const ctx = this.ctx;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x3, y3);
    ctx.lineTo(x4, y4);
    ctx.closePath();
    ctx.fill();
  },
  drawSky(state) {
    const ctx = this.ctx;
    const w = this.width;
    const h = this.height;
    const c = CFG.palette;
    const horizon = Math.round(h * 0.52);
    const g = ctx.createLinearGradient(0, 0, 0, horizon);
    g.addColorStop(0, c.skyTop);
    g.addColorStop(0.55, c.skyMid);
    g.addColorStop(1, c.skyLow);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, horizon + 2);
    const sx = w * 0.78;
    const sy = horizon * 0.42;
    const sr = Math.max(18, h * 0.045);
    const sg = ctx.createRadialGradient(sx, sy, sr * 0.2, sx, sy, sr * 2.2);
    sg.addColorStop(0, c.sunCore);
    sg.addColorStop(0.35, c.sun);
    sg.addColorStop(1, 'rgba(255,217,138,0)');
    ctx.fillStyle = sg;
    ctx.fillRect(sx - sr * 2.2, sy - sr * 2.2, sr * 4.4, sr * 4.4);
    ctx.fillStyle = 'rgba(255,240,220,0.75)';
    const t = state.time * 0.00002;
    for (let i = 0; i < 5; i++) {
      const cx = (((i * 0.23 + t * (0.2 + i * 0.05)) % 1.2) - 0.1) * w;
      const cy = horizon * (0.18 + i * 0.13);
      const cw = w * (0.06 + (i % 3) * 0.02);
      ctx.beginPath();
      ctx.ellipse(cx, cy, cw, cw * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    const vx = w * 0.32 - state.playerX * w * 0.02;
    const vw = w * 0.42;
    const vh = horizon * 0.62;
    ctx.fillStyle = c.volcano;
    ctx.beginPath();
    ctx.moveTo(vx - vw / 2, horizon);
    ctx.lineTo(vx - vw * 0.08, horizon - vh);
    ctx.lineTo(vx + vw * 0.06, horizon - vh * 0.94);
    ctx.lineTo(vx + vw / 2, horizon);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.volcanoSnow;
    ctx.beginPath();
    ctx.moveTo(vx - vw * 0.08, horizon - vh);
    ctx.lineTo(vx + vw * 0.06, horizon - vh * 0.94);
    ctx.lineTo(vx + vw * 0.02, horizon - vh * 0.78);
    ctx.lineTo(vx - vw * 0.03, horizon - vh * 0.8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.hillFar;
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    for (let x = 0; x <= w; x += w / 16) {
      ctx.lineTo(x, horizon - Math.sin(x * 0.004 + 1.2) * h * 0.05 - h * 0.03);
    }
    ctx.lineTo(w, horizon);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.hillNear;
    ctx.beginPath();
    ctx.moveTo(0, horizon);
    for (let x = 0; x <= w; x += w / 16) {
      ctx.lineTo(x, horizon - Math.sin(x * 0.006 + 4.0) * h * 0.035 - h * 0.012);
    }
    ctx.lineTo(w, horizon);
    ctx.closePath();
    ctx.fill();
  },
  renderSegment(seg) {
    const w = this.width;
    const p1 = seg.p1.screen;
    const p2 = seg.p2.screen;
    const c = CFG.palette;
    const fog = seg.fog;
    const grass = this.fogged(seg.color === 'light' ? c.grassLight : c.grassDark, fog);
    const road = this.fogged(seg.color === 'light' ? c.roadLight : c.roadDark, fog);
    const rumble = this.fogged(seg.color === 'light' ? c.rumbleLight : c.rumbleDark, fog);
    const lane = this.fogged(c.lane, fog);
    this.polygon(0, p2.y, w, p2.y, w, p1.y, 0, p1.y, grass);
    const r1 = p1.w / 5;
    const r2 = p2.w / 5;
    this.polygon(p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, rumble);
    this.polygon(p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, rumble);
    this.polygon(p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y, road);
    if (seg.color === 'light') {
      const lw1 = Math.max(1, p1.w * 2 / 32);
      const lw2 = Math.max(1, p2.w * 2 / 32);
      const lx1 = p1.x - p1.w / 3;
      const lx2 = p2.x - p2.w / 3;
      const rx1 = p1.x + p1.w / 3;
      const rx2 = p2.x + p2.w / 3;
      this.polygon(lx1 - lw1 / 2, p1.y, lx1 + lw1 / 2, p1.y, lx2 + lw2 / 2, p2.y, lx2 - lw2 / 2, p2.y, lane);
      this.polygon(rx1 - lw1 / 2, p1.y, rx1 + lw1 / 2, p1.y, rx2 + lw2 / 2, p2.y, rx2 - lw2 / 2, p2.y, lane);
    }
    if (seg.index === 0) this.renderFinish(seg);
  },
  renderFinish(seg) {
    const p1 = seg.p1.screen;
    const p2 = seg.p2.screen;
    const cols = 8;
    for (let i = 0; i < cols; i++) {
      const x1a = p1.x - p1.w + (2 * p1.w * i) / cols;
      const x1b = p1.x - p1.w + (2 * p1.w * (i + 1)) / cols;
      const x2a = p2.x - p2.w + (2 * p2.w * i) / cols;
      const x2b = p2.x - p2.w + (2 * p2.w * (i + 1)) / cols;
      const col = i % 2 === 0 ? '#111111' : '#f5f2e8';
      this.polygon(x1a, p1.y, x1b, p1.y, x2b, p2.y, x2a, p2.y, col);
    }
  },
  spriteScreen(seg, offset) {
    const s = seg.p1.screen;
    return {
      x: s.x + s.scale * offset * CFG.roadWidth * this.width / 2,
      y: s.y,
      sx: s.scale * this.width / 2,
      sy: s.scale * this.height / 2
    };
  },
  clipTo(seg) {
    const ctx = this.ctx;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, this.width, seg.clip);
    ctx.clip();
  },
  renderSprite(spr, seg) {
    const pos = this.spriteScreen(seg, spr.offset);
    if (pos.sx <= 0) return;
    this.clipTo(seg);
    if (spr.type === 'pine') this.drawPine(pos.x, pos.y, pos.sx, pos.sy);
    else if (spr.type === 'rock') this.drawRock(pos.x, pos.y, pos.sx, pos.sy);
    else if (spr.type === 'bush') this.drawBush(pos.x, pos.y, pos.sx, pos.sy);
    else if (spr.type === 'billboard') this.drawBillboard(pos.x, pos.y, pos.sx, pos.sy, spr.text);
    this.ctx.restore();
  },
  drawPine(x, y, sx, sy) {
    const ctx = this.ctx;
    const c = CFG.palette;
    const h = 2400 * sy;
    const w = 900 * sx;
    ctx.fillStyle = c.pineTrunk;
    ctx.fillRect(x - w * 0.06, y - h * 0.18, w * 0.12, h * 0.18);
    ctx.fillStyle = c.pine;
    for (let i = 0; i < 3; i++) {
      const ty = y - h * (0.15 + i * 0.28);
      const tw = w * (1 - i * 0.26);
      const th = h * 0.34;
      ctx.beginPath();
      ctx.moveTo(x, ty - th);
      ctx.lineTo(x - tw / 2, ty);
      ctx.lineTo(x + tw / 2, ty);
      ctx.closePath();
      ctx.fill();
    }
  },
  drawRock(x, y, sx, sy) {
    const ctx = this.ctx;
    const c = CFG.palette;
    const h = 800 * sy;
    const w = 1100 * sx;
    ctx.fillStyle = c.rockDark;
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y);
    ctx.lineTo(x - w * 0.28, y - h * 0.85);
    ctx.lineTo(x + w * 0.15, y - h);
    ctx.lineTo(x + w / 2, y - h * 0.45);
    ctx.lineTo(x + w * 0.32, y);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c.rock;
    ctx.beginPath();
    ctx.moveTo(x - w * 0.28, y - h * 0.85);
    ctx.lineTo(x + w * 0.15, y - h);
    ctx.lineTo(x + w * 0.32, y - h * 0.55);
    ctx.lineTo(x - w * 0.05, y - h * 0.5);
    ctx.closePath();
    ctx.fill();
  },
  drawBush(x, y, sx, sy) {
    const ctx = this.ctx;
    const c = CFG.palette;
    const r = 700 * sy;
    const rx = 1300 * sx;
    ctx.fillStyle = c.bush;
    ctx.beginPath();
    ctx.ellipse(x - rx * 0.3, y - r * 0.5, rx * 0.32, r * 0.55, 0, 0, Math.PI * 2);
    ctx.ellipse(x + rx * 0.3, y - r * 0.5, rx * 0.32, r * 0.55, 0, 0, Math.PI * 2);
    ctx.ellipse(x, y - r * 0.9, rx * 0.36, r * 0.6, 0, 0, Math.PI * 2);
    ctx.fill();
  },
  drawBillboard(x, y, sx, sy, text) {
    const ctx = this.ctx;
    const c = CFG.palette;
    const bw = 1600 * sx;
    const bh = 750 * sy;
    const postH = 1100 * sy;
    const by = y - postH - bh;
    ctx.fillStyle = c.billboardPost;
    ctx.fillRect(x - bw * 0.04, by + bh, bw * 0.08, postH);
    ctx.fillStyle = c.billboard;
    ctx.fillRect(x - bw / 2, by, bw, bh);
    ctx.strokeStyle = '#8a7a5a';
    ctx.lineWidth = Math.max(1, bh * 0.04);
    ctx.strokeRect(x - bw / 2, by, bw, bh);
    ctx.fillStyle = '#2a2118';
    ctx.font = 'bold ' + Math.max(6, Math.round(bh * 0.34)) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text || 'MERAPI', x, by + bh / 2);
  },
  renderBoost(seg) {
    const p1 = seg.p1.screen;
    const p2 = seg.p2.screen;
    const ctx = this.ctx;
    const cy = (p1.y + p2.y) / 2;
    const cw = (p1.w + p2.w) / 2;
    const cx = (p1.x + p2.x) / 2;
    const dy = (p1.y - p2.y);
    ctx.fillStyle = 'rgba(64,224,208,0.9)';
    ctx.beginPath();
    ctx.moveTo(cx - cw * 0.5, cy - dy * 0.25);
    ctx.lineTo(cx, cy + dy * 0.25);
    ctx.lineTo(cx + cw * 0.5, cy - dy * 0.25);
    ctx.lineTo(cx + cw * 0.5, cy + dy * 0.1);
    ctx.lineTo(cx, cy + dy * 0.6);
    ctx.lineTo(cx - cw * 0.5, cy + dy * 0.1);
    ctx.closePath();
    ctx.fill();
  },
  renderCoin(seg) {
    const pos = this.spriteScreen(seg, seg.coin.offset);
    if (pos.sx <= 0) return;
    this.clipTo(seg);
    const r = Math.max(2, 260 * pos.sy);
    const ctx = this.ctx;
    ctx.fillStyle = '#ffd23e';
    ctx.beginPath();
    ctx.arc(pos.x, pos.y - r * 1.6, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b8860b';
    ctx.font = 'bold ' + Math.max(6, Math.round(r)) + 'px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('$', pos.x, pos.y - r * 1.6);
    this.ctx.restore();
  },
  renderTrafficCar(car, seg) {
    const pos = this.spriteScreen(seg, car.offset);
    if (pos.sx <= 0) return;
    this.clipTo(seg);
    const w = 950 * pos.sx;
    const h = 600 * pos.sy;
    this.drawCarRear(pos.x, pos.y, w, h, car.color, 0);
    this.ctx.restore();
  },
  drawCarRear(x, y, w, h, color, tilt) {
    const ctx = this.ctx;
    ctx.save();
    ctx.translate(x, y);
    if (tilt) ctx.rotate(tilt);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(0, 0, w * 0.55, h * 0.1, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-w * 0.5, 0);
    ctx.lineTo(-w * 0.46, -h * 0.55);
    ctx.lineTo(-w * 0.34, -h * 0.85);
    ctx.lineTo(w * 0.34, -h * 0.85);
    ctx.lineTo(w * 0.46, -h * 0.55);
    ctx.lineTo(w * 0.5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#1c2733';
    ctx.beginPath();
    ctx.moveTo(-w * 0.3, -h * 0.8);
    ctx.lineTo(w * 0.3, -h * 0.8);
    ctx.lineTo(w * 0.26, -h * 0.55);
    ctx.lineTo(-w * 0.26, -h * 0.55);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(-w * 0.42, -h * 0.92, w * 0.84, h * 0.07);
    ctx.fillStyle = '#ff2e2e';
    ctx.fillRect(-w * 0.44, -h * 0.42, w * 0.16, h * 0.1);
    ctx.fillRect(w * 0.28, -h * 0.42, w * 0.16, h * 0.1);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(-w * 0.5, -h * 0.14, w, h * 0.12);
    ctx.fillStyle = '#111111';
    ctx.fillRect(-w * 0.52, -h * 0.28, w * 0.08, h * 0.3);
    ctx.fillRect(w * 0.44, -h * 0.28, w * 0.08, h * 0.3);
    ctx.restore();
  },
  renderPlayer(state) {
    const w = this.width;
    const h = this.height;
    const cw = w * 0.15;
    const ch = cw * 0.62;
    const x = w / 2 + state.steer * w * 0.01;
    const y = h - Math.max(6, h * 0.015);
    const bounce = Math.sin(state.time * 30) * (state.speed / CFG.maxSpeed) * h * 0.004;
    this.drawCarRear(x, y - bounce, cw, ch, CFG.palette.playerCar, state.steer * 0.06);
  },
  render(state) {
    const w = this.width;
    const h = this.height;
    this.drawSky(state);
    const baseSegment = Track.findSegment(state.position);
    const basePercent = (state.position % CFG.segmentLength) / CFG.segmentLength;
    const playerSegment = Track.findSegment(state.position + CFG.playerZ);
    const playerPercent = ((state.position + CFG.playerZ) % CFG.segmentLength) / CFG.segmentLength;
    const playerY = Util.interpolate(playerSegment.p1.world.y, playerSegment.p2.world.y, playerPercent);
    let maxy = h;
    let x = 0;
    let dx = -(baseSegment.curve * basePercent);
    for (let n = 0; n < CFG.drawDistance; n++) {
      const seg = Track.segments[(baseSegment.index + n) % Track.segments.length];
      seg.looped = seg.index < baseSegment.index;
      seg.fog = Math.exp(-Math.pow(n / CFG.drawDistance, 2) * CFG.fogDensity);
      seg.clip = maxy;
      seg.rendered = false;
      const camZ = state.position - (seg.looped ? Track.trackLength : 0);
      this.project(seg.p1, (state.playerX * CFG.roadWidth) - x, playerY + CFG.cameraHeight, camZ, CFG.cameraDepth, w, h, CFG.roadWidth);
      this.project(seg.p2, (state.playerX * CFG.roadWidth) - x - dx, playerY + CFG.cameraHeight, camZ, CFG.cameraDepth, w, h, CFG.roadWidth);
      x = x + dx;
      dx = dx + seg.curve;
      if (seg.p1.camera.z <= CFG.cameraDepth || seg.p2.screen.y >= seg.p1.screen.y || seg.p2.screen.y >= maxy) continue;
      this.renderSegment(seg);
      seg.rendered = true;
      maxy = seg.p1.screen.y;
    }
    for (let n = CFG.drawDistance - 1; n >= 0; n--) {
      const seg = Track.segments[(baseSegment.index + n) % Track.segments.length];
      if (!seg.rendered) continue;
      for (let i = 0; i < seg.cars.length; i++) this.renderTrafficCar(seg.cars[i], seg);
      for (let i = 0; i < seg.sprites.length; i++) this.renderSprite(seg.sprites[i], seg);
      if (seg.boost) this.renderBoost(seg);
      if (seg.coin && !seg.coin.taken) this.renderCoin(seg);
    }
    this.renderPlayer(state);
  }
};
