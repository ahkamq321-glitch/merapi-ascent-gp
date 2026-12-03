// Merapi Ascent GP — player car physics and race progress.
const Player = {
  position: 0,
  playerX: 0,
  speed: 0,
  steer: 0,
  lap: 1,
  lapStart: 0,
  lastLap: 0,
  fastestLap: null,
  finished: false,
  finishTime: 0,
  coins: 0,
  boostTime: 0,
  boostCooldown: 0,
  offRoad: false,
  reset() {
    this.position = 0;
    this.playerX = 0;
    this.speed = 0;
    this.steer = 0;
    this.lap = 1;
    this.lapStart = 0;
    this.lastLap = 0;
    this.fastestLap = null;
    this.finished = false;
    this.finishTime = 0;
    this.coins = 0;
    this.boostTime = 0;
    this.boostCooldown = 0;
    this.offRoad = false;
  },
  update(dt, now) {
    const playerSegment = Track.findSegment(this.position + CFG.playerZ);
    const speedPercent = this.speed / CFG.maxSpeed;
    const dx = dt * 2 * speedPercent;
    const startPosition = this.position;
    if (Input.up) this.speed += CFG.accel * dt;
    else if (Input.down) this.speed += CFG.braking * dt;
    else this.speed += CFG.decel * dt;
    if (Input.left) {
      this.playerX -= dx;
      this.steer = -1;
    } else if (Input.right) {
      this.playerX += dx;
      this.steer = 1;
    } else {
      this.steer = 0;
    }
    this.playerX -= dx * speedPercent * playerSegment.curve * CFG.centrifugal;
    this.offRoad = Math.abs(this.playerX) > 1;
    if (this.offRoad && this.speed > CFG.offRoadLimit) this.speed += CFG.offRoadDecel * dt;
    if (this.boostTime > 0) this.boostTime -= dt;
    const cap = this.boostTime > 0 ? CFG.maxSpeed * 1.45 : CFG.maxSpeed;
    this.speed = Util.clamp(this.speed, 0, cap);
    this.playerX = Util.clamp(this.playerX, -2.2, 2.2);
    this.position = Util.increase(this.position, dt * this.speed, Track.trackLength);
    if (this.position < startPosition) {
      const lapTime = now - this.lapStart;
      this.lastLap = lapTime;
      if (this.fastestLap === null || lapTime < this.fastestLap) this.fastestLap = lapTime;
      this.lap++;
      this.lapStart = now;
      if (this.lap > CFG.totalLaps) {
        this.finished = true;
        this.finishTime = now;
      }
    }
    if (this.boostCooldown > 0) this.boostCooldown -= dt;
    const seg = Track.findSegment(this.position + CFG.playerZ);
    if (seg.boost && this.boostCooldown <= 0) {
      this.boostTime = 1.2;
      this.boostCooldown = 3;
      this.speed = Math.min(this.speed + 4000, CFG.maxSpeed * 1.45);
    }
    if (seg.coin && !seg.coin.taken && Math.abs(this.playerX - seg.coin.offset) < 0.35) {
      seg.coin.taken = true;
      this.coins++;
    }
  }
};
