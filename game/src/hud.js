// Merapi Ascent GP — HUD, title screen, countdown, results and confetti.
const HUD = {
  confetti: [],
  fmt(t) {
    if (t === null || t === undefined || !isFinite(t)) return '--:--.-';
    const m = Math.floor(t / 60);
    const s = t - m * 60;
    return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1);
  },
  fmtSpeed(speed) {
    return Math.round((speed / CFG.maxSpeed) * 220);
  },
  bar(ctx, w, h, state) {
    const pad = Math.round(h * 0.012);
    const bh = Math.round(h * 0.075);
    ctx.fillStyle = 'rgba(245,242,232,0.94)';
    ctx.fillRect(pad, pad, w - pad * 2, bh);
    ctx.fillStyle = '#1c2733';
    ctx.font = 'bold ' + Math.round(bh * 0.42) + 'px sans-serif';
    ctx.textBaseline = 'middle';
    const y = pad + bh / 2;
    ctx.textAlign = 'left';
    ctx.fillText('Time ' + this.fmt(state.raceTime), pad * 2, y);
    ctx.fillText('Fastest ' + this.fmt(state.fastestLap), w * 0.28, y);
    ctx.textAlign = 'center';
    ctx.fillText(this.fmtSpeed(state.speed) + ' km/h', w * 0.58, y);
    ctx.fillText('Coins ' + state.coins, w * 0.69, y);
    ctx.textAlign = 'right';
    ctx.fillText('Lap ' + Math.min(state.lap, CFG.totalLaps) + '/' + CFG.totalLaps, w * 0.8, y);
    ctx.fillText('Pos ' + state.rank + '/' + CFG.fieldSize, w - pad * 2, y);
    const bw = w - pad * 2;
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.fillRect(pad, pad + bh + 4, bw, 5);
    ctx.fillStyle = state.boostTime > 0 ? '#40e0d0' : '#e8491d';
    ctx.fillRect(pad, pad + bh + 4, bw * (state.speed / (CFG.maxSpeed * 1.45)), 5);
  },
  title(ctx, w, h, state) {
    const cx = w / 2;
    ctx.fillStyle = 'rgba(20,16,40,0.45)';
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold ' + Math.round(h * 0.11) + 'px sans-serif';
    ctx.fillText('MERAPI', cx, h * 0.34);
    ctx.fillStyle = '#f5efe0';
    ctx.font = 'bold ' + Math.round(h * 0.11) + 'px sans-serif';
    ctx.fillText('ASCENT GP', cx, h * 0.46);
    ctx.font = Math.round(h * 0.032) + 'px sans-serif';
    ctx.fillStyle = '#f5efe0';
    ctx.fillText('A pseudo-3D climb up the volcano — 3 laps, 7 rivals, one summit.', cx, h * 0.55);
    ctx.fillText('Arrows / WASD to drive  •  Up gas  •  Down brake  •  Left / Right steer', cx, h * 0.61);
    ctx.fillText('Off-road slows you down  •  Green pads boost  •  Grab the gold coins', cx, h * 0.66);
    if (state.bestLap) ctx.fillText('Best lap: ' + this.fmt(state.bestLap), cx, h * 0.71);
    const blink = Math.floor(state.time * 2) % 2 === 0;
    if (blink) {
      ctx.font = 'bold ' + Math.round(h * 0.04) + 'px sans-serif';
      ctx.fillStyle = '#40e0d0';
      ctx.fillText('PRESS ENTER OR CLICK TO START', cx, h * 0.8);
    }
  },
  countdown(ctx, w, h, n) {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = 'bold ' + Math.round(h * 0.28) + 'px sans-serif';
    ctx.fillStyle = n === 'GO' ? '#40e0d0' : '#ffd98a';
    ctx.fillText(String(n), w / 2, h * 0.45);
  },
  results(ctx, w, h, state) {
    this.updateConfetti(w, h);
    ctx.fillStyle = 'rgba(20,16,40,0.55)';
    ctx.fillRect(0, 0, w, h);
    this.drawConfetti(ctx);
    const cx = w / 2;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold ' + Math.round(h * 0.09) + 'px sans-serif';
    ctx.fillText(state.rank === 1 ? 'SUMMIT CONQUERED!' : 'FINISH!', cx, h * 0.3);
    ctx.fillStyle = '#f5efe0';
    ctx.font = Math.round(h * 0.038) + 'px sans-serif';
    ctx.fillText('Position: ' + state.rank + ' / ' + CFG.fieldSize, cx, h * 0.44);
    ctx.fillText('Total time: ' + this.fmt(state.finishTime), cx, h * 0.5);
    ctx.fillText('Fastest lap: ' + this.fmt(state.fastestLap), cx, h * 0.56);
    ctx.fillText('Coins: ' + state.coins, cx, h * 0.62);
    const blink = Math.floor(state.time * 2) % 2 === 0;
    if (blink) {
      ctx.font = 'bold ' + Math.round(h * 0.036) + 'px sans-serif';
      ctx.fillStyle = '#40e0d0';
      ctx.fillText('PRESS ENTER TO RACE AGAIN', cx, h * 0.74);
    }
  },
  spawnConfetti(w, h) {
    this.confetti = [];
    for (let i = 0; i < 120; i++) {
      this.confetti.push({
        x: Math.random() * w,
        y: -Math.random() * h * 0.5,
        vx: (Math.random() - 0.5) * 120,
        vy: 120 + Math.random() * 180,
        size: 4 + Math.random() * 8,
        color: ['#ffd23e', '#40e0d0', '#e8491d', '#f5efe0', '#8e44ad'][i % 5],
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 6
      });
    }
  },
  updateConfetti(w, h) {
    for (const p of this.confetti) {
      p.x += p.vx * 0.016;
      p.y += p.vy * 0.016;
      p.rot += p.vr * 0.016;
      if (p.y > h + 20) { p.y = -20; p.x = Math.random() * w; }
    }
  },
  drawConfetti(ctx) {
    for (const p of this.confetti) {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
      ctx.restore();
    }
  }
};
