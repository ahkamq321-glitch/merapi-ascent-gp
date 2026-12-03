// Merapi Ascent GP — traffic field: seven AI rivals that stay close.
const Traffic = {
  cars: [],
  colors: ['#2e86ff', '#f5c542', '#8e44ad', '#2ecc71', '#e67e22', '#ecf0f1', '#ff5e8a'],
  reset() {
    this.cars = [];
    const lanes = [-0.66, 0, 0.66];
    for (let i = 0; i < CFG.fieldSize - 1; i++) {
      const ahead = i < 3;
      this.cars.push({
        z: ahead ? (i + 1) * 900 : -(i - 2) * 900,
        offset: lanes[i % 3],
        baseSpeed: CFG.maxSpeed * (0.72 + Util.rand(i * 7 + 3) * 0.22),
        speed: 0,
        color: this.colors[i % this.colors.length],
        lap: 1
      });
    }
  },
  update(dt, player) {
    for (const seg of Track.segments) seg.cars.length = 0;
    for (const car of this.cars) {
      car.speed = car.baseSpeed;
      for (const other of this.cars) {
        if (other === car) continue;
        const gap = Util.increase(other.z - car.z, 0, Track.trackLength);
        if (gap > 0 && gap < 1200 && Math.abs(other.offset - car.offset) < 0.5) {
          car.speed = Math.min(car.speed, other.speed * 0.92);
        }
      }
      const startZ = car.z;
      car.z = Util.increase(car.z, dt * car.speed, Track.trackLength);
      if (car.z < startZ) car.lap++;
      car.offset += Math.sin(car.z * 0.0002 + car.color.length) * dt * 0.05;
      car.offset = Util.clamp(car.offset, -0.8, 0.8);
      const seg = Track.findSegment(car.z);
      seg.cars.push(car);
    }
    const pz = player.position + CFG.playerZ;
    for (const car of this.cars) {
      const fwd = Util.increase(car.z - pz, 0, Track.trackLength);
      const back = Util.increase(pz - car.z, 0, Track.trackLength);
      if (Math.min(fwd, back) < CFG.segmentLength * 0.9 && Math.abs(car.offset - player.playerX) < 0.55) {
        player.speed = Math.max(0, player.speed * 0.55);
        car.offset += (car.offset < player.playerX ? -0.3 : 0.3);
        car.offset = Util.clamp(car.offset, -0.9, 0.9);
      }
    }
  },
  progress(car) {
    return (car.lap - 1) * Track.trackLength + car.z;
  },
  playerRank(player) {
    const pp = (player.lap - 1) * Track.trackLength + player.position;
    let rank = 1;
    for (const car of this.cars) {
      if (this.progress(car) > pp) rank++;
    }
    return rank;
  }
};
