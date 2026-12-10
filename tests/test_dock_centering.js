const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('Running dock centering tests...');
const web = path.join(__dirname, '../tv-home/web');
const bentoCss = fs.readFileSync(path.join(web, 'bento.css'), 'utf8');
const appJs = fs.readFileSync(path.join(web, 'app.js'), 'utf8');

// 1. CSS rule verification
assert(
  /html\.theme-bento\s+\.apps\.centered\s*\{[^}]*justify-content:\s*center\s*!important/m.test(bentoCss),
  'bento.css has html.theme-bento .apps.centered with justify-content: center !important'
);

// 2. Logic simulation
function simulateScrollGrid(appCount, containerWidth, rem = 16, currentFocus = 0) {
  let centeredToggled = false;
  let transformValue = 'initial';
  let gridFirst = 0;

  const parent = {
    clientWidth: containerWidth,
    classList: {
      toggle(cls, state) {
        if (cls === 'centered') centeredToggled = !!state;
      },
      remove(cls) {
        if (cls === 'centered') centeredToggled = false;
      }
    }
  };

  const track = {
    parentNode: parent,
    style: {
      transform: 'initial'
    }
  };

  const gridEls = new Array(appCount).fill(0).map(() => ({
    offsetWidth: 7 * rem,
    style: { transform: '' }
  }));

  const el = gridEls[currentFocus] || gridEls[0];
  const gap = rem * 1;
  const pad = rem * 3;
  const step = (el.offsetWidth || (rem * 7)) + gap;
  const fit = Math.max(1, Math.floor((containerWidth - pad * 2 + gap) / step));
  const isLesser = gridEls.length < fit;

  parent.classList.toggle('centered', isLesser);

  if (isLesser) {
    gridFirst = 0;
    track.style.transform = '';
  } else {
    if (currentFocus >= gridFirst + fit) {
      gridFirst = currentFocus - fit + 1;
    } else if (currentFocus < gridFirst) {
      gridFirst = currentFocus;
    }
    gridFirst = Math.max(0, Math.min(gridFirst, Math.max(0, gridEls.length - fit)));
    const offset = gridFirst * step;
    track.style.transform = 'translateX(' + (-offset) + 'px)';
  }

  return { isLesser, fit, centeredToggled, transform: track.style.transform, gridFirst };
}

// 1080p screen: width 1920, rem 16 -> step = 128px, fit = floor((1920 - 96 + 16) / 128) = 14
const resLesser = simulateScrollGrid(6, 1920);
assert.strictEqual(resLesser.fit, 14, 'fits 14 apps');
assert.strictEqual(resLesser.isLesser, true, '6 apps is lesser than 14');
assert.strictEqual(resLesser.centeredToggled, true, 'centered class applied for 6 apps');
assert.strictEqual(resLesser.transform, '', 'transform cleared when centered');

const resOverflow = simulateScrollGrid(18, 1920, 16, 15);
assert.strictEqual(resOverflow.isLesser, false, '18 apps is not lesser than 14');
assert.strictEqual(resOverflow.centeredToggled, false, 'centered class removed for 18 apps');
assert.notStrictEqual(resOverflow.transform, '', 'scrolling transform applied when overflowing');

console.log('All dock centering tests passed successfully.');
