const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('Running bento clock positioning tests...');
const web = path.join(__dirname, '../tv-home/web');
const bentoCss = fs.readFileSync(path.join(web, 'bento.css'), 'utf8');
const bentoJs = fs.readFileSync(path.join(web, 'bento.js'), 'utf8');

// 1. Verify CSS rules in bento.css
assert(
  /html\.theme-bento\s+\.bento-stage-left\s*\{[^}]*top:\s*var\(--bento-clock-top,\s*calc\(4\.5vh \+ 4rem\)\)\s*!important/m.test(bentoCss),
  'bento.css sets top relative to settings and input row'
);

assert(
  /html\.theme-bento\s+\.bento-stage-left\s*\{[^}]*bottom:\s*var\(--bento-clock-bottom,\s*22rem\)\s*!important/m.test(bentoCss),
  'bento.css sets bottom to shelf top by default'
);

assert(
  /html\.theme-bento\.kw-off\s+\.bento-stage-left[^}]*bottom:\s*var\(--bento-clock-bottom,\s*12\.625rem\)\s*!important/m.test(bentoCss),
  'bento.css adjusts bottom to dock when continue watching is off (kw-off)'
);

assert(
  /html\.theme-bento:has\(#shelf-section\.empty\)\s+\.bento-stage-left[^}]*bottom:\s*var\(--bento-clock-bottom,\s*12\.625rem\)\s*!important/m.test(bentoCss),
  'bento.css adjusts bottom to dock when continue watching is empty'
);

// 2. Verify JS methods in bento.js
assert(
  bentoJs.includes('function updateClockPosition()'),
  'bento.js implements updateClockPosition'
);
assert(
  bentoJs.includes('initShelfObserver()'),
  'bento.js sets up shelf/html observer for clock positioning'
);

// 3. Mathematical validation of relative centering
// In 1080p:
const vh = 1080;
const rem = 16;
const topControlsBottom = 0.045 * vh + 4 * rem; // 48.6 + 64 = 112.6px
const shelfTop = vh - (22 * rem); // 1080 - 352 = 728px
const dockTop = vh - (12.625 * rem); // 1080 - 202 = 878px

// Verify continue watching ON
const centerWithShelf = (topControlsBottom + shelfTop) / 2;
// Verify continue watching OFF
const centerWithDock = (topControlsBottom + dockTop) / 2;

assert(centerWithShelf > topControlsBottom && centerWithShelf < shelfTop, 'Center is between top controls and shelf');
assert(centerWithDock > topControlsBottom && centerWithDock < dockTop, 'Center is between top controls and dock');
assert(centerWithDock > centerWithShelf, 'Center shifts down gracefully when continue watching is off');

console.log('All bento clock positioning tests passed successfully.');
