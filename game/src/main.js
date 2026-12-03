// Merapi Ascent GP — game loop, state machine, fullscreen resize, shot hooks.
const Game = {
  state: 'title',
  raceTime: 0,
  countdown: 0,
  countdownShown: '',
  time: 0,
  canvas: null,
  bestLap: null,
  shot: null,
  frozen: false,
  _last: 0,
  init() {
    const params = new URLSearchParams(window.location.search);
    this.shot = params.get('shot');
    this.canvas = document.getElementById('game');
    Render.init(this.canvas);
    Input.init();
    Track.build();
    try {
      const saved = window.localStorage.getItem('merapi-best-lap');
      if (saved) this.bestLap = parseFloat(saved);
    } catch (e) { this.bestLap = null; }
    const self = this;
    window.addEventListener('resize', function () { self.resize(); });
    this.resize();
    if (this.shot === 'race') {
      this.startRace();
      this.state = 'race';
      this.frozen = true;
      Player.position = 70000;
      Player.speed = CFG.maxSpeed * 0.72;
      Player.lap = 2;
      this.raceTime = 41.2;
      for (let i = 0; i < Traffic.cars.length; i++) {
        const car = Traffic.cars[i];
        car.lap = 2;
        if (i < 3) car.z = Player.position + (i + 1) * 1600;
        else car.z = Player.position - (i - 2) * 2200;
        car.offset = [-0.66, 0, 0.66, -0.33, 0.33][i % 5];
        Track.findSegment(car.z).cars.push(car);
      }
    } else if (this.shot === 'results') {
      this.state = 'results';
      Player.finished = true;
      Player.finishTime = 132.4;
      Player.fastestLap = 41.2;
      Player.coins = 6;
      Player.lap = CFG.totalLaps + 1;
      this.raceTime = 132.4;
      HUD.spawnConfetti(this.canvas.width, this.canvas.height);
    }
    requestAnimationFrame(function (t) { self.loop(t); });
  },
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.round(window.innerWidth * dpr);
    const h = Math.round(window.innerHeight * dpr);
    this.canvas.width = w;
    this.canvas.height = h;
    Render.resize(w, h);
  },
  startRace() {
    Player.reset();
    Traffic.reset();
    this.raceTime = 0;
    this.countdown = 3.6;
    this.countdownShown = '3';
    this.state = 'countdown';
    AudioSys.ensure();
  },
  toResults() {
    this.state = 'results';
    HUD.spawnConfetti(this.canvas.width, this.canvas.height);
    AudioSys.fanfare();
    if (Player.fastestLap !== null && (this.bestLap === null || Player.fastestLap < this.bestLap)) {
      this.bestLap = Player.fastestLap;
      try { window.localStorage.setItem('merapi-best-lap', String(this.bestLap)); } catch (e) {}
    }
  },
  loop(t) {
    const self = this;
    requestAnimationFrame(function (nt) { self.loop(nt); });
    const now = t / 1000;
    const dt = Math.min(0.05, now - (this._last || now));
    this._last = now;
    this.time = now;
    if (this.state === 'title') {
      if (Input.consumeAnyKey()) this.startRace();
    } else if (this.state === 'countdown') {
      this.countdown -= dt;
      const n = this.countdown > 2.6 ? '3' : this.countdown > 1.6 ? '2' : this.countdown > 0.6 ? '1' : 'GO';
      if (n !== this.countdownShown) {
        this.countdownShown = n;
        AudioSys.beep(n === 'GO' ? 880 : 440, 0.18);
      }
      if (this.countdown <= 0) this.state = 'race';
    } else if (this.state === 'race') {
      if (!this.frozen) {
        this.raceTime += dt;
        Player.update(dt, this.raceTime);
        Traffic.update(dt, Player);
        AudioSys.setEngine(Player.speed / CFG.maxSpeed, Player.offRoad);
        if (Player.finished) this.toResults();
      }
    } else if (this.state === 'results') {
      if (Input.consumeAnyKey()) this.startRace();
    }
    const snap = this.snapshot();
    Render.render(snap);
    const st = this.state;
    if (st === 'title') HUD.title(Render.ctx, Render.width, Render.height, snap);
    else if (st === 'countdown') HUD.countdown(Render.ctx, Render.width, Render.height, this.countdownShown);
    else if (st === 'results') HUD.results(Render.ctx, Render.width, Render.height, snap);
    else HUD.bar(Render.ctx, Render.width, Render.height, snap);
    window.MERAPI_READY = true;
  },
  snapshot() {
    return {
      position: Player.position,
      playerX: Player.playerX,
      speed: Player.speed,
      steer: Player.steer,
      lap: Player.lap,
      raceTime: this.raceTime,
      fastestLap: Player.fastestLap,
      rank: Traffic.playerRank(Player),
      coins: Player.coins,
      boostTime: Player.boostTime,
      finishTime: Player.finishTime,
      bestLap: this.bestLap,
      time: this.time,
      offRoad: Player.offRoad
    };
  }
};
window.addEventListener('load', function () { Game.init(); });
