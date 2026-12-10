const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('Running app icon fallback tests...');
const web = path.join(__dirname, '../tv-home/web');
const bentoCss = fs.readFileSync(path.join(web, 'bento.css'), 'utf8');
const appJs = fs.readFileSync(path.join(web, 'app.js'), 'utf8');
const appCss = fs.readFileSync(path.join(web, 'app.css'), 'utf8');

// 1. CSS container styling verification (white container)
assert(
  /html\.theme-bento\s+\.grid\s+\.tile\.app\s+\.face\.icon\s*\{[^}]*background:\s*#ffffff\s*!important/m.test(bentoCss),
  'bento.css defines white background for .face.icon'
);
assert(
  /html\.theme-bento\s+\.grid\s+\.tile\s+\.face\.no-icon[^}]*\{[^}]*background:\s*#ffffff\s*!important/m.test(bentoCss),
  'bento.css defines white background for .face.no-icon'
);

// 2. CSS scale verification (50% scale, not edge-to-edge)
assert(
  /html\.theme-bento\s+\.grid\s+\.tile\.app\s+\.face\.icon\s+img\s*\{[^}]*width:\s*50%\s*!important;[^}]*height:\s*50%\s*!important/m.test(bentoCss),
  'bento.css scales .face.icon img to 50% width and height'
);
assert(
  /html\.theme-bento\s+\.grid\s+\.tile\s+\.face\.no-icon\s+svg[^}]*\{[^}]*width:\s*50%\s*!important;[^}]*height:\s*50%\s*!important/m.test(bentoCss),
  'bento.css scales .face.no-icon svg to 50% width and height'
);

// 3. app.css verification
assert(
  /\.app\s+\.face\.icon,\s*\.app\s+\.face\.no-icon[^}]*\{[^}]*background:\s*#ffffff\s*!important/m.test(appCss),
  'app.css defines white background for .face.icon and .face.no-icon'
);
assert(
  /\.app\s+\.face\.icon\s+img\s*\{[^}]*width:\s*50%;[^}]*height:\s*50%/m.test(appCss),
  'app.css scales .face.icon img to 50%'
);

// 4. app.js logic verification
assert(appJs.includes('function appFallbackIcon('), 'app.js contains appFallbackIcon function');
assert(appJs.includes('face no-icon'), 'app.js sets face no-icon container');

console.log('All app icon fallback tests passed successfully.');
