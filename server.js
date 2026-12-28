'use strict';
const { runtime, readRuntime, sdkPath } = require('./runtime');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const { randomUUID } = require('node:crypto');
const types = {
    '.html': 'text/html',
    '.js': 'text/javascript',
    '.css': 'text/css',
    '.json': 'application/json',
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.woff': 'font/woff',
    '.woff2': 'font/woff2',
    '.ttf': 'font/ttf',
};
function validate(name) {
    if (
        typeof name !== 'string' ||
        name.length > 300 ||
        name.split('/').some((s) => !s || s.startsWith('.') || /[\\%?#:\x00-\x1f]/.test(s))
    )
        throw Error('path');
}
function pack(files) {
    const manifest = files.get('manifest.conf');
    if (!manifest || manifest.length > 32768) throw Error('manifest');
    const config = new Map();
    for (const line of manifest
        .toString()
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)) {
        if (!line.trim() || line.trim().startsWith('#')) continue;
        const match = /^([\w-]+)=(.*)$/.exec(line.trim());
        if (!match || config.has(match[1])) throw Error('manifest');
        config.set(match[1], match[2].trim());
    }
    const entry = config.get('gui_entrypoint');
    if (config.get('type') !== 'gui-extension' || !config.get('id') || !/^\d+$/.test(config.get('gui_api')))
        throw Error('manifest');
    if (!entry || !entry.startsWith('assets/') || !entry.endsWith('.html') || !files.has(entry))
        throw Error('entry');
    let size = 0;
    if (files.size > 1000) throw Error('limit');
    for (const [name, bytes] of files) {
        validate(name);
        if (
            name !== 'manifest.conf' &&
            (!name.startsWith('assets/') || !Object.hasOwn(types, path.extname(name)))
        )
            throw Error('asset');
        size += bytes.length;
        if (size > 12 * 1024 * 1024) throw Error('limit');
    }
    const prefix = '/view/' + randomUUID() + '/';
    return {
        files,
        prefix,
        info: {
            id: config.get('id'),
            name: config.get('gui_label') || config.get('name') || config.get('id'),
            api: config.get('gui_api'),
            url: prefix + entry.split('/').map(encodeURIComponent).join('/'),
        },
    };
}
function load(root) {
    const files = new Map();
    let size = 0;
    function visit(name) {
        validate(name);
        const file = path.join(root, name),
            stat = fs.lstatSync(file);
        if (stat.isSymbolicLink()) throw Error('symlink');
        if (name !== 'manifest.conf' && stat.isDirectory()) {
            for (const child of fs.readdirSync(file)) if (!child.startsWith('.')) visit(name + '/' + child);
        } else if (stat.isFile() && (name === 'manifest.conf' || Object.hasOwn(types, path.extname(name)))) {
            size += stat.size;
            if (size > 12 * 1024 * 1024 || files.size >= 1000) throw Error('limit');
            files.set(name, fs.readFileSync(file));
        }
    }
    visit('manifest.conf');
    visit('assets');
    return pack(files);
}
function create(root = path.join(__dirname, 'example'), sdkDir) {
    let sdk = sdkDir ? readRuntime(sdkDir) : null;
    const describe = () => ({ ...current.info, localApi: sdk?.api || null });
    const initial = load(root);
    let current = initial;
    return http.createServer(async (req, res) => {
        const host = '127.0.0.1:' + req.socket.localPort;
        const send = (status, body = '', type = 'text/plain') => {
            res.writeHead(status, {
                'Content-Type': type,
                'Cache-Control': 'no-store',
                'X-Content-Type-Options': 'nosniff',
                'Referrer-Policy': 'no-referrer',
            });
            res.end(body);
        };
        const json = (data) => send(200, JSON.stringify(data), 'application/json');
        res.setHeader(
            'Content-Security-Policy',
            "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'",
        );
        res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), usb=()');
        if (req.headers.host !== host) return send(403);
        try {
            const url = decodeURIComponent(req.url.split('?')[0]);
            // Opaque sandbox frames can label their own static subresources cross-site.
            const dest = req.headers['sec-fetch-dest'];
            const subresource =
                req.method === 'GET' &&
                ['script', 'style', 'image', 'font'].includes(dest) &&
                (url.startsWith(current.prefix) || url === sdkPath || url === sdk?.url);
            if (req.headers['sec-fetch-site'] === 'cross-site' && !subresource) return send(403);
            if (req.method === 'POST') {
                if (
                    req.headers.origin !== 'http://' + host ||
                    req.headers['content-type'] !== 'application/json'
                )
                    return send(403);
                if (url === '/reset') {
                    current = initial;
                    return json(describe());
                }
                if (url === '/detach') {
                    sdk = null;
                    return json(describe());
                }
                if (url !== '/open' && url !== '/runtime') return send(404);
                let size = 0;
                const parts = [];
                for await (const part of req) {
                    size += part.length;
                    if (size > (url === '/runtime' ? 600000 : 18 * 1024 * 1024)) return send(413);
                    parts.push(part);
                }
                const entries = JSON.parse(Buffer.concat(parts).toString());
                if (url === '/runtime') {
                    sdk = runtime(entries.js, entries.config);
                    return json(describe());
                }
                if (!Array.isArray(entries) || entries.length > 1000) throw Error('limit');
                const files = new Map();
                for (const [name, base64] of entries) {
                    if (typeof base64 !== 'string' || files.has(name)) throw Error('asset');
                    files.set(name, Buffer.from(base64, 'base64'));
                }
                current = pack(files);
                return json(describe());
            }
            if (req.method !== 'GET') return send(405);
            if (url === '/info') return json(describe());
            if (sdk && url === sdk.url) {
                if (req.headers['sec-fetch-dest'] !== 'script') return send(403);
                return send(200, sdk.js, 'text/javascript');
            }
            if (url.startsWith(current.prefix)) {
                const key = url.slice(current.prefix.length);
                if (!key.startsWith('assets/') || !current.files.has(key)) return send(404);
                res.setHeader(
                    'Content-Security-Policy',
                    "sandbox allow-scripts; default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self' data:; frame-ancestors 'self'; base-uri 'none'; form-action 'none'",
                );
                const ext = path.extname(key);
                if (ext === '.html' && req.headers['sec-fetch-dest'] === 'document') return send(403);
                if (sdk && ext === '.html') {
                    return send(
                        200,
                        current.files.get(key).toString().replaceAll(sdkPath, sdk.url),
                        types[ext],
                    );
                }
                return send(200, current.files.get(key), types[ext]);
            }
            const routes = new Map([
                ['/', 'index.html'],
                ['/app.js', 'app.js'],
                ['/style.css', 'style.css'],
                ['/data/integration/mzd-gui-runtime/sdk.js', 'sdk.js'],
            ]);
            const file = routes.get(url);
            if (!file) return send(404);
            send(200, fs.readFileSync(path.join(__dirname, 'web', file)), types[path.extname(file)]);
        } catch {
            send(400, 'Invalid GUI package');
        }
    });
}
if (require.main === module) {
    try {
        const args = process.argv.slice(2);
        const at = args.indexOf('--sdk');
        let sdkDir;
        if (at !== -1) {
            if (!args[at + 1]) throw Error('Missing SDK directory');
            sdkDir = args.splice(at, 2)[1];
        }
        if (args.length > 1) throw Error('Usage: node server.js [extension] [--sdk directory]');
        const server = create(args[0], sdkDir);
        server.once('error', () => {
            console.error('Cannot listen on 127.0.0.1:8090');
            process.exitCode = 1;
        });
        server.listen(8090, '127.0.0.1', () => console.log('http://127.0.0.1:8090/'));
    } catch (e) {
        console.error('Cannot load extension or SDK:', e.code || e.message);
        process.exitCode = 1;
    }
}
module.exports = { create, load, pack };
