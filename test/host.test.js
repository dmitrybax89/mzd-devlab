'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { create, pack } = require('../server');
const fs = require('node:fs');
const vm = require('node:vm');
const manifest = 'id=other\ntype=gui-extension\ngui_api=4\ngui_entrypoint=assets/other.html';
const pair = [
    ['manifest.conf', manifest],
    ['assets/other.html', '<p>Independent</p>'],
];
const encode = (rows) =>
    JSON.stringify(rows.map(([name, data]) => [name, Buffer.from(data).toString('base64')]));
test('Independent extension, reset, isolation and invalid imports', async (t) => {
    const server = create();
    server.listen(0, '127.0.0.1');
    await once(server, 'listening');
    t.after(() => server.close());
    const base = 'http://127.0.0.1:' + server.address().port;
    const post = (route, rows, origin = base) =>
        fetch(base + route, {
            method: 'POST',
            headers: { origin, 'content-type': 'application/json' },
            body: encode(rows),
        });
    const initial = await (await fetch(base + '/info')).json();
    assert.equal(initial.id, 'signal-scope');
    assert.match(
        (await fetch(base + initial.url)).headers.get('content-security-policy'),
        /sandbox allow-scripts/,
    );
    assert.equal((await post('/open', pair, 'https://other.invalid')).status, 403);
    const app = await (await post('/open', pair)).json();
    assert.equal(app.api, '4');
    assert.equal(await (await fetch(base + app.url)).text(), pair[1][1]);
    assert.equal((await fetch(base + initial.url)).status, 404);
    for (const key of [
        '../x.js',
        'assets/../x.js',
        'assets/.local.json',
        'assets/run.sh',
        'assets/x.lua',
        'assets/other.html',
    ]) {
        assert.equal((await post('/open', [...pair, [key, '']])).status, 400);
    }
    assert.equal((await fetch(base + app.url)).status, 200);
    assert.equal((await post('/reset', [])).status, 200);
    assert.equal((await fetch(base + initial.url)).status, 200);
    assert.equal((await fetch(base + '/server.js')).status, 404);
});
test('Reject missing entry and duplicate keys', () => {
    for (const s of [manifest + '\nid=other', manifest.replace('other.html', 'missing.html')]) {
        assert.throws(() => pack(new Map([['manifest.conf', Buffer.from(s)], pair[1]])));
    }
});
test('Three locales, lifecycle, stale tokens and timeout', () => {
    for (const [lang, locale] of [
        ['en', 'en_US'],
        ['ru', 'ru_RU'],
        ['uk', 'uk_UA'],
    ]) {
        const sent = [],
            events = {},
            timers = new Set();
        const parent = { postMessage: (m) => sent.push(m) };
        const origin = 'http://127.0.0.1:8090',
            window = {};
        vm.runInNewContext(fs.readFileSync('web/sdk.js', 'utf8'), {
            window,
            parent,
            URLSearchParams,
            location: { origin, search: '?lang=' + lang, hash: '#one' },
            addEventListener: (key, fn) => (events[key] = fn),
            setTimeout(fn) {
                timers.add(fn);
                return fn;
            },
            clearTimeout(fn) {
                timers.delete(fn);
            },
        });
        const api = window.MzdGuiModule;
        assert.equal(api.language(), locale);
        api.ready();
        assert.equal(sent.at(-1).kind, 'ready');
        const post = (kind, extra = {}) =>
            events.message({ source: parent, origin, data: { token: 'one', kind, ...extra } });
        let count = 0,
            err,
            value;
        api.onInput(() => count++);
        post('suspend');
        post('input');
        post('resume');
        post('input');
        assert.equal(count, 1);
        api.request('current', {}, (e, v) => {
            value = v;
        });
        post('result', { seq: 1, token: 'stale', value: 8 });
        assert.equal(value, undefined);
        post('result', { seq: 1, value: 9 });
        assert.equal(value, 9);
        api.request('test', (e) => {
            err = e;
        });
        [...timers][0]();
        assert.match(err, /timed out/);
        post('dispose');
        post('input');
        assert.equal(count, 1);
        assert.equal(timers.size, 0);
    }
});

test('Documentation links and code examples match across locales', () => {
    const path = require('node:path');
    for (const prefix of ['README', 'AGENTS', 'docs/guide']) {
        let first;
        for (const suffix of ['', '.ru', '.uk']) {
            const file = prefix + suffix + '.md';
            const text = fs.readFileSync(file, 'utf8');
            for (const [, target] of text.matchAll(/\]\(([^)]+)\)/g)) {
                if (!target.startsWith('http')) assert(fs.existsSync(path.join(path.dirname(file), target)), target);
            }
            const blocks = text.match(/```[\s\S]*?```/g) || [];
            first ??= blocks;
            assert.deepEqual(blocks, first);
        }
    }
});
