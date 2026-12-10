// Koi Pond Theme tests: BentoKoi engine, micro-tile geometry, diurnal cycle, and theme switching
// Run: node tests/test_theme_koi.js
const assert = require("assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

console.log("Running Koi Pond Theme tests...");

const web = path.join(__dirname, "../tv-home/web");

// Mock HTML Canvas 2D Context
function createMockCanvas(w, h) {
  return {
    width: w,
    height: h,
    getBoundingClientRect: function () {
      return { width: w, height: h, top: 0, left: 0, right: w, bottom: h };
    },
    getContext: function (type) {
      if (type !== '2d') return null;
      return {
        canvas: this,
        save: function () {},
        restore: function () {},
        beginPath: function () {},
        closePath: function () {},
        moveTo: function () {},
        lineTo: function () {},
        arc: function () {},
        arcTo: function () {},
        stroke: function () {},
        fill: function () {},
        clip: function () {},
        clearRect: function () {},
        fillRect: function () {},
        drawImage: function () {},
        createImageData: function (w, h) {
          return { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) };
        },
        putImageData: function () {},
        createLinearGradient: function () {
          return { addColorStop: function () {} };
        },
        createRadialGradient: function () {
          return { addColorStop: function () {} };
        }
      };
    }
  };
}

// Setup VM sandbox
const sandbox = {
  window: {},
  document: {
    createElement: function (tag) {
      if (tag === 'canvas') return createMockCanvas(1920, 1080);
      return {};
    },
    documentElement: {
      classList: {
        contains: function (c) { return c === 'theme-bento'; },
        add: function () {},
        remove: function () {}
      },
      className: 'theme-bento'
    },
    getElementById: function (id) {
      if (id === 'bento-diffusion-canvas') return createMockCanvas(1920, 1080);
      return null;
    },
    addEventListener: function () {}
  },
  location: { search: '' },
  localStorage: {
    _data: {},
    getItem: function (k) { return this._data[k] || null; },
    setItem: function (k, v) { this._data[k] = String(v); }
  },
  requestAnimationFrame: function (cb) { return 1; },
  cancelAnimationFrame: function (id) {},
  setInterval: function () { return 1; },
  clearInterval: function () {},
  performance: { now: function () { return Date.now(); } }
};
sandbox.window = sandbox;
sandbox.self = sandbox;

vm.createContext(sandbox);

// 1. Load bento-koi.js
const koiCode = fs.readFileSync(path.join(web, "bento-koi.js"), "utf8");
vm.runInContext(koiCode, sandbox);

assert(sandbox.BentoKoi, "BentoKoi should be defined on sandbox");
assert(typeof sandbox.BentoKoi.create === "function", "BentoKoi.create should be a function");

// 2. Test BentoKoi creation and tile density
const canvas1080 = createMockCanvas(1920, 1080);
const engine = sandbox.BentoKoi.create(canvas1080, { targetTileSize: 12, gap: 1.5, pad: 2 });

assert(engine.cols >= 130, "Columns should be >= 130 at 1080p with 12px tiles (got " + engine.cols + ")");
assert(engine.rows >= 70, "Rows should be >= 70 at 1080p with 12px tiles (got " + engine.rows + ")");
assert.strictEqual(engine.tileW, engine.tileH, "Mirror tiles must be strictly square (tileW === tileH)");
assert.strictEqual(engine.tileW, 12, "Mirror tiles must not be resized or stretched");
const totalTiles = engine.cols * engine.rows;
assert(totalTiles >= 10000, "Micro-tile count should be >= 10,000 tiles (10x density) - got " + totalTiles);
console.log("  Tile density verified: " + engine.cols + "x" + engine.rows + " = " + totalTiles + " tiles");

// 3. Test Diurnal cycle color transitions
engine.setByHour(0); // Midnight
const nightWater = engine.waterState;
assert(nightWater.deep[2] < 0.1, "Midnight water deep blue should be dark");

engine.setByHour(12); // Midday noon
const noonWater = engine.waterState;
assert(noonWater.light[2] > nightWater.light[2], "Noon water should be significantly brighter than midnight");
console.log("  Diurnal cycle verified: Night light=" + nightWater.light[2].toFixed(3) + " -> Noon light=" + noonWater.light[2].toFixed(3));

// 4. Test Fish Simulation and undulation
assert.strictEqual(engine.fishList.length, 2, "Engine should have exactly 2 autonomous orange koi fish");
const f0 = engine.fishList[0];
const initialX = f0.x;
const initialY = f0.y;
engine.render(100);
engine.render(200);
assert(f0.x !== initialX || f0.y !== initialY, "Fish should move position during simulation");
assert(f0.joints.length >= 14, "Fish should have articulated kinematic spine joints for organic undulation (got " + f0.joints.length + ")");
assert(engine.bgImageData && engine.bgImageData.data.length > 0, "Continuous background buffer must exist for gap filling");
assert(engine.bgImageData.data[0] > 0 || engine.bgImageData.data[1] > 0 || engine.bgImageData.data[2] > 0, "Background buffer must render continuous water and light reflections");
console.log("  Fish kinematics and continuous gap-filling reflection verified");

// 5. Test Ripple generation
engine.ripples = [];
assert.strictEqual(engine.ripples.length, 0, "Ripples should start empty");
engine.emitRipple(500, 500, 0.8);
assert.strictEqual(engine.ripples.length, 1, "Ripples should contain 1 active ripple");
assert.strictEqual(engine.ripples[0].intensity, 0.8, "Ripple intensity should match input");
console.log("  Ripple propagation verified");

// 6. Test Lifecycle
engine.start();
assert.strictEqual(engine.active, true, "Engine should be active after start()");
engine.stop();
assert.strictEqual(engine.active, false, "Engine should be inactive after stop()");

// 7. Test Theme Switching Integration in bento.js
const bentoDiffCode = fs.readFileSync(path.join(web, "bento-diffusion.js"), "utf8");
vm.runInContext(bentoDiffCode, sandbox);
const bentoCode = fs.readFileSync(path.join(web, "bento.js"), "utf8");
vm.runInContext(bentoCode, sandbox);

assert(sandbox.window.BentoTheme, "BentoTheme should be defined");
assert(typeof sandbox.window.BentoTheme.setTheme === "function", "BentoTheme.setTheme should exist");
assert(typeof sandbox.window.BentoTheme.getTheme === "function", "BentoTheme.getTheme should exist");

// Toggle theme to koi
sandbox.window.BentoTheme.setTheme("koi");
assert.strictEqual(sandbox.window.BentoTheme.getTheme(), "koi", "Active theme should be koi");

// Verify reload persistence with JSON-encoded strings (as stored by keep())
sandbox.localStorage.setItem("tvhome.theme", JSON.stringify("koi"));
sandbox.localStorage.setItem("couch.tvhome.theme", JSON.stringify("koi"));
vm.runInContext(bentoCode, sandbox);
assert.strictEqual(sandbox.window.BentoTheme.getTheme(), "koi", "Reload must read JSON-stringified 'koi'");

// Toggle theme back to gradients
sandbox.window.BentoTheme.setTheme("gradients");
assert.strictEqual(sandbox.window.BentoTheme.getTheme(), "gradients", "Active theme should be gradients");

sandbox.localStorage.setItem("couch.tvhome.theme", JSON.stringify("gradients"));
vm.runInContext(bentoCode, sandbox);
assert.strictEqual(sandbox.window.BentoTheme.getTheme(), "gradients", "Reload must read JSON-stringified 'gradients'");

console.log("  Theme switcher & storage persistence verified");

// 8. Test Smooth Fish Surface Color Interpolation
const outCol1 = [0, 0, 0];
const outCol2 = [0, 0, 0];
const hit1 = { dist: 5, s: 0.30, v: 0, shade: 0.6, flag: 1 };
const hit2 = { dist: 5, s: 0.31, v: 0, shade: 0.6, flag: 1 };
f0.computeSurfaceColor(hit1, 1.0, outCol1);
f0.computeSurfaceColor(hit2, 1.0, outCol2);
const colorDelta = Math.hypot(outCol1[0] - outCol2[0], outCol1[1] - outCol2[1], outCol1[2] - outCol2[2]);
assert(colorDelta < 0.15, "Surface color delta between adjacent body coordinates must be smooth (got " + colorDelta + ")");
console.log("  Smooth fish surface color interpolation verified (delta=" + colorDelta.toFixed(4) + ")");

console.log("All Koi Pond Theme tests passed successfully!");
