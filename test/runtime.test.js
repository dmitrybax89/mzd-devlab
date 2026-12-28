'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { once } = require('node:events');
const { runtime, readRuntime, sdkPath } = require('../runtime');
const { create } = require('../server');
const js = '// MzdGuiModule mzd-gui-fixture';
test('Validate runtime and declared API before switching', () => {
    assert.equal(runtime(js, '# sample\r\napi=5\r\n').api, 5);
    for (const bad of ['api=0', 'api=-1', 'api=2\napi=5', 'api=5x', 'api=1' + ' '.repeat(4096)])
        assert.throws(() => runtime(js, bad));
    for (const bad of ['abc', js + '\0', js + ' '.repeat(262144)]) assert.throws(() => runtime(bad, 'api=5'));
});
test('CLI reads two regular files and rejects symbolic links', (t) => {
    const root = fs.mkdtempSync(path.join(require('node:os').tmpdir(), 'devlab-'));
    t.after(() => fs.rmSync(root, { recursive: true, force: true }));
    fs.writeFileSync(path.join(root, 'sdk.js'), js);
    const conf = path.join(root, 'api.conf');
    fs.writeFileSync(conf, 'api=5');
    assert.equal(readRuntime(root).api, 5);
    fs.renameSync(conf, conf + '.real');
    fs.symlinkSync(conf + '.real', conf);
    assert.throws(() => readRuntime(root));
});
test('Local SDK is opt-in, origin checked and discarded on disconnect', async (t) => {
    const server = create();
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => server.close());
    const base = 'http://127.0.0.1:' + server.address().port;
    const get = (url, headers = {}) => fetch(base + url, { headers });
    const post = (url, config = 'api=5', origin = base) =>
        fetch(base + url, {
            method: 'POST',
            headers: { origin, 'content-type': 'application/json' },
            body: JSON.stringify({ js, config }),
        });
    const info = await (await get('/info')).json();
    assert.equal(info.localApi, null);
    assert.equal((await get('/info', { 'sec-fetch-site': 'cross-site' })).status, 403);
    assert.equal((await post('/runtime', 'api=5', 'https://other.invalid')).status, 403);
    const active = await (await post('/runtime')).json();
    assert.equal(active.localApi, 5);
    assert(!JSON.stringify(active).includes(js));
    assert.equal((await post('/runtime', 'bad')).status, 400);
    const html = await (await get(info.url)).text();
    const url = html.match(/\/runtime\/[a-f0-9-]+\/sdk\.js/)[0];
    assert.equal((await get(url)).status, 403);
    const headers = { 'sec-fetch-dest': 'script' };
    const script = await get(url, headers);
    assert.equal(script.headers.get('cache-control'), 'no-store');
    assert.equal(await script.text(), js);
    assert.equal((await post('/detach')).status, 200);
    assert.equal((await get(url, headers)).status, 404);
    assert((await (await get(info.url)).text()).includes(sdkPath));
});
