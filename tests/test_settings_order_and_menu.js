const fs = require('fs');
const assert = require('assert');

const appJs = fs.readFileSync('tv-home/web/app.js', 'utf8');
const bentoJs = fs.readFileSync('tv-home/web/bento.js', 'utf8');
const i18nJs = fs.readFileSync('tv-home/web/i18n.js', 'utf8');

// Verify SECS order
const secsMatch = appJs.match(/var SECS = (\[[\s\S]*?\]);/);
assert(secsMatch, 'SECS found');
const secs = eval(secsMatch[1]);
assert.strictEqual(secs[0][0], 'look', 'first section is look');
assert.strictEqual(secs[1][0], 'apps', 'second section is apps');
assert.deepStrictEqual(secs.slice(2).map(s => s[0]), ['language', 'location', 'weather', 'people', 'quick', 'about'], 'remaining sections match');

// Verify window exports
assert(appJs.includes('window.openGear = openGear'), 'openGear exported');
assert(appJs.includes('window.closeGear = closeGear'), 'closeGear exported');
assert(appJs.includes('window.openTvSettings = openTvSettings'), 'openTvSettings exported');

// Verify bento action calls openGear
assert(bentoJs.includes('window.openGear'), 'bento activateAction calls openGear');

// Verify gear text
assert(i18nJs.includes('gear_home: "Launcher settings"'), 'gear_home updated');
assert(i18nJs.includes('gear_tv: "System settings (Android)"'), 'gear_tv updated');
assert(i18nJs.includes('sec_look: "Looks and themes"'), 'sec_look updated');

console.log('All settings order & menu tests passed!');
