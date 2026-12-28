// DevLab adapter for a subset of the view API. No native bridge.
(function () {
    'use strict';
    const origin = location.origin;
    const handlers = {},
        queue = new Map();
    let id = 0,
        closed = false,
        paused = false;
    const token = location.hash.slice(1);
    const emit = (kind, data = {}) => {
        if (!closed) parent.postMessage({ kind, token, ...data }, origin);
    };
    const lang = new URLSearchParams(location.search).get('lang') || 'en';
    const locale = { en: 'en_US', ru: 'ru_RU', uk: 'uk_UA' }[lang];
    function finish(seq, err, value) {
        const job = queue.get(seq);
        if (job) {
            clearTimeout(job.timer);
            queue.delete(seq);
            job.cb(err, value);
        }
    }
    function dispose() {
        if (closed) return;
        closed = true;
        for (const seq of queue.keys()) finish(seq, 'Closed');
        handlers.Dispose?.();
    }
    const api = {
        ready() {
            emit('ready');
        },
        close() {
            emit('close');
        },
        language() {
            return locale;
        },
        loadLanguage(fn) {
            queueMicrotask(() => fn(locale, 'ltr'));
        },
        t(key, fallback, values = {}) {
            return String(fallback || key).replace(/\{(\w+)\}/g, (s, k) => values[k] ?? s);
        },
        log(text) {
            emit('log', { text: String(text).slice(0, 180) });
        },
        notify(text) {
            api.log(text);
        },
        send(type) {
            api.log('send · ' + type);
        },
        setLayout(layout) {
            api.log('layout · ' + layout);
        },
        request(op, args, cb, timeout) {
            if (typeof args === 'function') {
                timeout = cb;
                cb = args;
                args = {};
            }
            if (typeof cb !== 'function') return;
            if (closed) return cb('Closed');
            const seq = ++id;
            queue.set(seq, {
                cb,
                timer: setTimeout(() => finish(seq, 'Service request timed out.'), timeout || 5000),
            });
            emit('request', { op, seq });
        },
    };
    for (const key of ['Input', 'Suspend', 'Resume', 'Dispose', 'Message'])
        api['on' + key] = (fn) => {
            handlers[key] = fn;
        };
    addEventListener('message', (e) => {
        if (e.origin !== origin || e.source !== parent || e.data?.token !== token || closed) return;
        const d = e.data;
        if (d.kind === 'result') finish(d.seq, d.error, d.value);
        if (d.kind === 'input' && !paused) handlers.Input?.(d.action, 'step');
        if (d.kind === 'suspend' && !paused) {
            paused = true;
            handlers.Suspend?.();
        }
        if (d.kind === 'resume' && paused) {
            paused = false;
            handlers.Resume?.();
        }
        if (d.kind === 'dispose') dispose();
    });
    addEventListener('keydown', (e) => {
        const k = {
            ArrowUp: 'up',
            ArrowDown: 'down',
            ArrowLeft: 'left',
            ArrowRight: 'right',
            Enter: 'select',
            Escape: 'back',
            m: 'rotateRight',
            n: 'rotateLeft',
        }[e.key];
        if (typeof k === 'string' && !paused && !closed) {
            e.preventDefault();
            handlers.Input?.(k, 'step');
        }
    });
    addEventListener('error', (e) => api.log(e.message));
    addEventListener('pagehide', dispose);
    window.MzdGuiModule = api;
})();
