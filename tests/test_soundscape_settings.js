const fs = require('fs');
const path = require('path');
const assert = require('assert');

console.log('Running Soundscape settings tests...');
const appJs = fs.readFileSync(path.join(__dirname, '../tv-home/web/app.js'), 'utf8');

// cycleSoundscape must pass skipDirty: true to saveSettings
assert(/cycleSoundscape\(\)[\s\S]*?saveSettings\(true\);/.test(appJs), 'cycleSoundscape must call saveSettings(true)');

// soundscape-vol in settings must pass skipDirty: true to saveSettings
assert(/key:\s*"soundscape-vol"[\s\S]*?saveSettings\(true\);/.test(appJs), 'soundscape-vol must call saveSettings(true)');

// pauseVideo must accept keepSound flag and only stop soundscape if !keepSound
assert(/function pauseVideo\(keepSound\)\s*\{\s*if \(!keepSound\)\s*stopSoundscape\(\);/.test(appJs), 'pauseVideo must support keepSound parameter');

// openSettings must call pauseVideo(true) so soundscapes do not cut out when configuring settings
assert(/function openSettings\(\)[\s\S]*?pauseVideo\(true\);/.test(appJs), 'openSettings must call pauseVideo(true)');

console.log('Soundscape settings tests passed.');
