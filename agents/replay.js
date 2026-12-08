#!/usr/bin/env node
/** Пересобрать world.html из events.json (например, после правок карты): node agents/replay.js agents/results/<прогон> */
const fs = require('fs');
const path = require('path');
const { World } = require('./world');
const dir = path.resolve(process.argv[2] || '.');
const w = new World();
const gz = path.join(dir, 'events.json.gz');
w.events = JSON.parse(fs.existsSync(gz) ? require('zlib').gunzipSync(fs.readFileSync(gz)).toString('utf8') : fs.readFileSync(path.join(dir, 'events.json'), 'utf8'));
const init = w.events.find((e) => e.type === 'init');
w.saveReplay(path.join(dir, 'world.html'), init ? init.meta : {});
console.log(`✓ ${path.join(dir, 'world.html')}`);
