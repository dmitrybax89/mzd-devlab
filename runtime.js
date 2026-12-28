'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const sdkPath = '/data/integration/mzd-gui-runtime/sdk.js';
function runtime(js, config) {
    if (
        typeof config !== 'string' ||
        typeof js !== 'string' ||
        Buffer.byteLength(config) > 4096 ||
        Buffer.byteLength(js) > 262144 ||
        !js.includes('MzdGuiModule') ||
        !js.includes('mzd-gui-') ||
        js.includes('\0')
    )
        throw Error('sdk');
    const entries = config
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter((line) => /^api\s*=/.test(line));
    const match = entries.length === 1 && /^api\s*=\s*([1-9]\d{0,3})$/.exec(entries[0]);
    if (!match) throw Error('api');
    const id = randomUUID();
    return { id, api: Number(match[1]), js, url: '/runtime/' + id + '/sdk.js' };
}
function readRuntime(root) {
    if (!fs.lstatSync(root).isDirectory()) throw Error('directory');
    function read(name, max) {
        const file = path.join(root, name),
            stat = fs.lstatSync(file);
        if (!stat.isFile() || stat.size > max) throw Error('file');
        return fs.readFileSync(file, 'utf8');
    }
    return runtime(read('sdk.js', 262144), read('api.conf', 4096));
}
module.exports = { runtime, readRuntime, sdkPath };
