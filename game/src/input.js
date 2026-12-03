// Merapi Ascent GP — keyboard, mouse and touch input.
const Input = {
  left: false,
  right: false,
  up: false,
  down: false,
  anyKey: false,
  _down: {},
  init() {
    const self = this;
    window.addEventListener('keydown', function (e) {
      self._down[e.code] = true;
      self.anyKey = true;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') self.left = true;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') self.right = true;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') self.up = true;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') self.down = true;
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].indexOf(e.code) >= 0) e.preventDefault();
    });
    window.addEventListener('keyup', function (e) {
      self._down[e.code] = false;
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') self.left = false;
      if (e.code === 'ArrowRight' || e.code === 'KeyD') self.right = false;
      if (e.code === 'ArrowUp' || e.code === 'KeyW') self.up = false;
      if (e.code === 'ArrowDown' || e.code === 'KeyS') self.down = false;
    });
    window.addEventListener('mousedown', function () { self.anyKey = true; });
    window.addEventListener('touchstart', function () { self.anyKey = true; }, { passive: true });
  },
  isDown(code) { return !!this._down[code]; },
  consumeAnyKey() {
    const v = this.anyKey;
    this.anyKey = false;
    return v;
  }
};
