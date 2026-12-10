const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('Running Bento ambient mode tests...');
const web = path.join(__dirname, '../tv-home/web');
const html = fs.readFileSync(path.join(web, 'index.html'), 'utf8');
const bentoCss = fs.readFileSync(path.join(web, 'bento.css'), 'utf8');
const bentoJs = fs.readFileSync(path.join(web, 'bento.js'), 'utf8');
const appJs = fs.readFileSync(path.join(web, 'app.js'), 'utf8');
const i18n = fs.readFileSync(path.join(web, 'i18n.js'), 'utf8');

// 1. HTML structure: hint inside #bento-stage with up chevron SVG & text span
assert(html.includes('id="bento-ambient-hint"'), 'index.html includes #bento-ambient-hint');
assert(html.includes('id="bento-ambient-hint-text"'), 'index.html includes #bento-ambient-hint-text');
assert(/id="bento-ambient-hint"[\s\S]*?<svg[^>]*>[\s\S]*?<path d="M6 15l6-6 6 6"/.test(html), 'hint includes up chevron SVG');

// 2. CSS rules: retract top controls & main.home, center clock, white hint + shadow
assert(
  /html\.theme-bento\.bento-ambient\s+\.bento-top-controls\s*\{[^}]*opacity:\s*0\s*!important/m.test(bentoCss),
  'bento.css retracts and hides .bento-top-controls in ambient mode'
);
assert(
  /html\.theme-bento\.bento-ambient\s+main\.home\s*\{[^}]*opacity:\s*0\s*!important/m.test(bentoCss),
  'bento.css retracts and hides main.home (Continue watching + Apps dock) in ambient mode'
);
assert(
  /html\.theme-bento\.bento-ambient\s+#bento-stage\s+#bento-clock-section\s*\{[^}]*top:\s*0\s*!important[^}]*bottom:\s*0\s*!important/m.test(bentoCss),
  'bento.css centers #bento-clock-section vertically across full screen in ambient mode'
);
assert(
  /html\.theme-bento\s+\.bento-ambient-hint\s*\{[^}]*color:\s*#ffffff\s*!important[^}]*text-shadow:/m.test(bentoCss),
  'bento.css styles .bento-ambient-hint in white with text-shadow'
);
assert(
  /html\.theme-bento\s+\.bento-ambient-hint\s+svg\s*\{[^}]*stroke:\s*#ffffff\s*!important[^}]*drop-shadow\(/m.test(bentoCss),
  'bento.css styles up chevron SVG in white with drop-shadow'
);

// 3. bento.js guards updateClockPosition during ambient mode
assert(
  /function updateClockPosition\(\)\s*\{[\s\S]*?bento-ambient/.test(bentoJs),
  'bento.js skips updateClockPosition while bento-ambient is active'
);

// 4. i18n.js has bento_ambient_hint in all 12 full language blocks (13 languages incl. es-MX fallback)
const hintCount = (i18n.match(/\bbento_ambient_hint:/g) || []).length;
assert.strictEqual(hintCount, 12, `bento_ambient_hint must exist in all 12 language dicts (found ${hintCount})`);
assert(i18n.includes('bento_ambient_hint: "Press Up to continue"'), 'English copy uses standard Press Up pattern');

// 5. app.js defines 2-minute timeout and ambient key/pointer handlers
assert(/var BENTO_AMBIENT_MS = 2 \* 60 \* 1000;/.test(appJs), '2-minute (120000ms) inactivity timeout defined');
assert(/function bentoAmbientAllowed\(\)/.test(appJs), 'bentoAmbientAllowed defined');
assert(/function setBentoAmbient\(on\)/.test(appJs), 'setBentoAmbient defined');
assert(/function resetBentoAmbient\(\)/.test(appJs), 'resetBentoAmbient defined');
assert(/function bentoAmbientKey\(e\)/.test(appJs), 'bentoAmbientKey defined');
assert(/function bentoAmbientPointer\(e\)/.test(appJs), 'bentoAmbientPointer defined');

// 6. Behavioral check of extracted functions
const sliceMatch = appJs.match(/function bentoAmbientAllowed\(\) \{[\s\S]*?\n  function setPeople\(/);
assert(sliceMatch, 'could extract bento ambient helpers');
const fnBody = sliceMatch[0].replace(/\n  function setPeople\($/, '');

const classSet = new Set(['theme-bento']);
let timers = [];
let nextId = 1;
const ctx = {
  BENTO: true,
  zone: 'grid',
  expanded: false,
  lift: null,
  ambientOpen: false,
  screenOffActive: false,
  idleAmbientActive: false,
  bentoAmbientTimer: null,
  bentoAmbientActive: false,
  bentoAmbientWakeUntil: 0,
  BENTO_AMBIENT_MS: 120000,
  kidsOn: () => false,
  document: {
    hidden: false,
    documentElement: {
      classList: {
        toggle: (cls, force) => { if (force) classSet.add(cls); else classSet.delete(cls); }
      }
    }
  },
  window: { BentoTheme: { updateClockPosition: () => {} } },
  $: () => ({ setAttribute: () => {}, textContent: '' }),
  t: () => 'Press Up to continue',
  arrowOf: (e) => e.key === 'ArrowUp' ? [0, -1] : e.key === 'ArrowDown' ? [0, 1] : null,
  isBack: (e) => e.key === 'Escape',
  isSettings: (e) => e.key === 'Settings',
  isOk: (e) => e.key === 'Enter',
  isMenu: () => false,
  resetIdlePhoto: () => {},
  setTimeout: (fn, ms) => { const id = nextId++; timers.push({ id, fn, ms }); return id; },
  clearTimeout: (id) => { timers = timers.filter(t => t.id !== id); },
};

const vm = require('vm');
vm.runInNewContext(
  `var BENTO=true, BENTO_AMBIENT_MS=120000, bentoAmbientTimer=null, bentoAmbientActive=false, bentoAmbientWakeUntil=0;
   var zone='grid', expanded=false, lift=null, ambientOpen=false, screenOffActive=false, idleAmbientActive=false;
   ${fnBody}`,
  ctx
);

ctx.resetBentoAmbient();
assert.strictEqual(timers.length, 1, 'schedules one timer on start/activity');
assert.strictEqual(timers[0].ms, 120000, 'timer waits 2 minutes (120000ms)');
assert.strictEqual(classSet.has('bento-ambient'), false, 'not active before timeout');

// Trigger timeout
const firstTimer = timers.shift();
firstTimer.fn();
assert.strictEqual(classSet.has('bento-ambient'), true, 'enters bento-ambient after 2 minutes');

// ArrowDown is swallowed without waking
let prevented = false, stopped = false;
const downRes = ctx.bentoAmbientKey({ key: 'ArrowDown', preventDefault: () => { prevented = true; }, stopPropagation: () => { stopped = true; } });
assert.strictEqual(downRes, true);
assert(prevented && stopped, 'ArrowDown prevented and stopped');
assert.strictEqual(classSet.has('bento-ambient'), true, 'ArrowDown does not exit ambient mode');

// ArrowUp wakes and consumes key
prevented = false; stopped = false;
const upRes = ctx.bentoAmbientKey({ key: 'ArrowUp', preventDefault: () => { prevented = true; }, stopPropagation: () => { stopped = true; } });
assert.strictEqual(upRes, true);
assert(prevented && stopped, 'ArrowUp prevented and stopped');
assert.strictEqual(classSet.has('bento-ambient'), false, 'ArrowUp exits ambient mode');
assert.strictEqual(timers.filter(t => t.ms === 120000).length, 1, 're-arms 2-minute timer on wake');

// Does not enter when settings is open
ctx.zone = 'settings';
ctx.resetBentoAmbient();
assert.strictEqual(timers.filter(t => t.ms === 120000).length, 0, 'does not schedule ambient timer inside settings');

console.log('All Bento ambient mode tests passed successfully.');
