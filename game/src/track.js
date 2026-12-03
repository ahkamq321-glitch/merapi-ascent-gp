// Merapi Ascent GP — track construction: segments, curves, hills, sprites.
// The mountain climb is one loop; one lap is the whole loop.
const Util = {
  rand(seed) {
    const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  },
  clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); },
  interpolate(a, b, p) { return a + (b - a) * p; },
  increase(start, inc, max) {
    let v = start + inc;
    while (v >= max) v -= max;
    while (v < 0) v += max;
    return v;
  }
};

const Track = {
  segments: [],
  trackLength: 0,
  lapLength: 0,
  lastY() {
    return this.segments.length === 0 ? 0 : this.segments[this.segments.length - 1].p2.world.y;
  },
  addSegment(curve, y) {
    const n = this.segments.length;
    this.segments.push({
      index: n,
      curve: curve,
      p1: { world: { x: 0, y: this.lastY(), z: n * CFG.segmentLength }, camera: {}, screen: {} },
      p2: { world: { x: 0, y: y, z: (n + 1) * CFG.segmentLength }, camera: {}, screen: {} },
      sprites: [],
      cars: [],
      color: Math.floor(n / CFG.rumbleLength) % 2 ? 'dark' : 'light',
      fog: 1,
      clip: 0,
      boost: false,
      coin: null
    });
  },
  easeIn(a, b, p) { return a + (b - a) * p * p; },
  easeInOut(a, b, p) { return a + (b - a) * ((-Math.cos(p * Math.PI) / 2) + 0.5); },
  addRoad(enter, hold, leave, curve, y) {
    const startY = this.lastY();
    const endY = startY + y * CFG.segmentLength;
    const total = enter + hold + leave;
    let n;
    for (n = 0; n < enter; n++) this.addSegment(this.easeIn(0, curve, n / enter), this.easeInOut(startY, endY, n / total));
    for (n = 0; n < hold; n++) this.addSegment(curve, this.easeInOut(startY, endY, (enter + n) / total));
    for (n = 0; n < leave; n++) this.addSegment(this.easeInOut(curve, 0, n / leave), this.easeInOut(startY, endY, (enter + hold + n) / total));
  },
  addSprite(segIndex, offset, type) {
    const seg = this.segments[segIndex];
    if (seg) seg.sprites.push({ offset: offset, type: type });
  },
  build() {
    this.segments = [];
    this.addRoad(50, 50, 50, 0, 0);
    this.addRoad(25, 50, 25, 2, 0);
    this.addRoad(25, 50, 25, 0, 20);
    this.addRoad(25, 50, 25, -3, 10);
    this.addRoad(25, 50, 25, 0, -20);
    this.addRoad(20, 40, 20, 4, 0);
    this.addRoad(20, 40, 20, -4, 10);
    this.addRoad(25, 50, 25, 2, 40);
    this.addRoad(15, 30, 15, -5, 0);
    this.addRoad(50, 100, 50, 0, 0);
    this.trackLength = this.segments.length * CFG.segmentLength;
    this.lapLength = this.trackLength;
    const billboards = ['MERAPI', 'TEH POCI', 'SATE AYAM', 'KOPI MERAPI', 'PUNCAK 2968m'];
    let bi = 0;
    for (let n = 0; n < this.segments.length; n++) {
      const r = Util.rand(n);
      if (n % 4 === 0 && n > 10) {
        const side = (n % 8 === 0) ? -1 : 1;
        if (r < 0.45) this.addSprite(n, side * (2.2 + Util.rand(n + 500) * 2.5), 'pine');
        else if (r < 0.62) this.addSprite(n, side * (2.6 + Util.rand(n + 900) * 2.0), 'rock');
        else if (r < 0.82) this.addSprite(n, side * (2.1 + Util.rand(n + 1300) * 1.6), 'bush');
      }
      if (n % 120 === 60) {
        const seg = this.segments[n];
        seg.sprites.push({ offset: (n % 240 === 60 ? -3.4 : 3.4), type: 'billboard', text: billboards[bi % billboards.length] });
        bi++;
      }
    }
    const boostAt = [120, 420, 700, 950];
    for (const b of boostAt) {
      for (let k = 0; k < 3; k++) {
        const seg = this.segments[b + k];
        if (seg) seg.boost = true;
      }
    }
    const coinSpots = [[200, -0.6], [201, -0.6], [202, -0.6], [500, 0.6], [501, 0.6], [502, 0.6], [800, 0], [801, 0], [802, 0]];
    for (const spot of coinSpots) {
      const seg = this.segments[spot[0]];
      if (seg) seg.coin = { offset: spot[1], taken: false };
    }
  },
  findSegment(z) {
    return this.segments[Math.floor(z / CFG.segmentLength) % this.segments.length];
  }
};
