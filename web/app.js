'use strict';
const $ = (id) => document.getElementById(id);
const labels = {
    open: ['Open folder', 'Открыть папку', 'Відкрити теку'],
    reset: ['Original app', 'Исходное приложение', 'Початковий застосунок'],
    reload: ['Restart', 'Заново', 'Перезапустити'],
    pause: ['Pause', 'Пауза', 'Пауза'],
    resume: ['Resume', 'Продолжить', 'Продовжити'],
    notice: [
        'Choose a trusted extension folder. The manifest and supported assets are sent only to this local server.',
        'Выбери папку проверенного расширения. Манифест и поддерживаемые ресурсы отправляются только на локальный сервер.',
        'Вибери теку перевіреного розширення. Маніфест і підтримувані ресурси надсилаються лише на локальний сервер.',
    ],
    events: ['SDK activity', 'События SDK', 'Події SDK'],
    clear: ['Clear', 'Очистить', 'Очистити'],
    vehicle: ['Virtual vehicle', 'Виртуальная машина', 'Віртуальне авто'],
    speed: ['Speed', 'Скорость', 'Швидкість'],
    brake: ['Brake', 'Тормоз', 'Гальмо'],
    keys: [
        'N/M rotate · Enter select · Esc back',
        'N/M поворот · Enter выбор · Esc назад',
        'N/M поворот · Enter вибір · Esc назад',
    ],
    service: ['Service response', 'Ответ сервиса', 'Відповідь сервісу'],
    delay: ['Delay', 'Задержка', 'Затримка'],
    auto: ['Synthetic data', 'Синтетические данные', 'Синтетичні дані'],
    empty: ['Empty', 'Пустые данные', 'Порожні дані'],
    error: ['Error', 'Ошибка', 'Помилка'],
    drop: ['No reply', 'Нет ответа', 'Без відповіді'],
    help: [
        'Synthetic operations: current, fast, compact. JSON returns your object for every request.',
        'Синтетические операции — current, fast, compact. В режиме JSON каждый запрос получает твой объект.',
        'Синтетичні операції — current, fast, compact. У режимі JSON кожен запит отримує твій об’єкт.',
    ],
    ready: ['Ready', 'Готово', 'Готово'],
    waiting: ['Waiting for SDK', 'Ожидание SDK', 'Очікування SDK'],
    bad: [
        'Check manifest.conf, assets and package size.',
        'Проверь manifest.conf, assets и размер пакета.',
        'Перевір manifest.conf, assets та розмір пакета.',
    ],
    stopped: ['Closed', 'Закрыто', 'Закрито'],
};
const tr = (k) => labels[k][$('lang').selectedIndex];
const set = (id, s) => {
    $(id).textContent = s;
};
const frame = document.querySelector('iframe');
new ResizeObserver(() => (frame.style.transform = 'scale(' + $('screen').clientWidth / 800 + ')')).observe(
    $('screen'),
);
let info,
    token,
    paused = false,
    state = 'waiting';
const timers = new Set(),
    lines = [];
function log(text) {
    lines.unshift(new Date().toLocaleTimeString() + '  ' + String(text).slice(0, 200));
    if (lines.length > 60) lines.pop();
    set('events', lines.join('\n'));
}
function translate() {
    document.documentElement.lang = $('lang').value;
    document.querySelectorAll('[data-t]').forEach((el) => (el.textContent = tr(el.dataset.t)));
    set('pause', tr(paused ? 'resume' : 'pause'));
    set('state', tr(state));
}
function send(kind, data = {}) {
    if (token) frame.contentWindow.postMessage({ kind, token, ...data }, '*');
}
function stop() {
    send('dispose');
    token = null;
    paused = false;
    for (const t of timers) clearTimeout(t);
    timers.clear();
}
function start() {
    if (!info) return;
    stop();
    state = 'waiting';
    translate();
    token = crypto.randomUUID();
    frame.src = info.url + '?lang=' + $('lang').value + '&run=' + token + '#' + token;
    set('name', info.name);
    set('api', 'GUI API ' + info.api + ' · ' + info.id);
    log(info.id);
}
async function load(url, body) {
    try {
        const res = await fetch(
            url,
            body
                ? {
                      method: 'POST',
                      headers: { 'Content-Type': 'application/json' },
                      body: JSON.stringify(body),
                  }
                : {},
        );
        if (!res.ok) throw Error();
        info = await res.json();
        start();
    } catch {
        set('state', tr('bad'));
    }
}
$('open').onclick = () => $('files').click();
$('files').onchange = async (e) => {
    const entries = [];
    try {
        let size = 0;
        for (const file of e.target.files) {
            const parts = file.webkitRelativePath.split('/').slice(1);
            const key = parts.join('/');
            if (parts.some((s) => s.startsWith('.'))) continue;
            if (
                key !== 'manifest.conf' &&
                !/^assets\/.+\.(html|js|css|json|png|jpe?g|webp|gif|svg|woff2?|ttf)$/.test(key)
            )
                continue;
            size += file.size;
            if (size > 12 * 1024 * 1024 || entries.length >= 1000) throw Error();
            const bytes = new Uint8Array(await file.arrayBuffer());
            let s = '';
            for (let i = 0; i < bytes.length; i += 8192)
                s += String.fromCharCode(...bytes.subarray(i, i + 8192));
            entries.push([key, btoa(s)]);
        }
        await load('/open', entries);
    } catch {
        set('state', tr('bad'));
    }
    e.target.value = '';
};
$('lang').onchange = start;
$('reload').onclick = start;
$('reset').onclick = () => load('/reset', {});
$('clear').onclick = () => {
    lines.length = 0;
    set('events', '');
};
$('pause').onclick = () => {
    paused = !paused;
    send(paused ? 'suspend' : 'resume');
    translate();
};
$('mode').onchange = () => {
    $('json').hidden = $('mode').value !== 'json';
};
function update() {
    set('rev', $('rpm').value);
    set('km', $('speed').value + ' km/h');
    set('ms', $('delay').value + ' ms');
}
for (const id of ['speed', 'rpm', 'delay']) $(id).oninput = update;
for (const [label, action] of [
    ['↶', 'rotateLeft'],
    ['↑', 'up'],
    ['↷', 'rotateRight'],
    ['←', 'left'],
    ['OK', 'select'],
    ['→', 'right'],
    ['↩', 'back'],
    ['↓', 'down'],
    ['⌂', 'home'],
]) {
    const button = document.createElement('button');
    button.textContent = label;
    button.title = action;
    button.onclick = () => {
        if (!paused) send('input', { action });
    };
    $('pad').append(button);
}
function request({ op, seq }) {
    if (typeof op !== 'string' || !Number.isSafeInteger(seq) || timers.size >= 64) return;
    const mode = $('mode').value;
    log(seq + ' · ' + op + ' · ' + mode);
    if (mode === 'drop') return;
    const row = (n) => ['int', 4, String(n)];
    const result = { seq, error: null, value: null };
    if (mode === 'error') result.error = 'Simulated error';
    else if (mode === 'json') {
        try {
            result.value = JSON.parse($('json').value);
        } catch {
            result.error = 'Invalid JSON';
        }
    } else if (!['current', 'fast', 'compact'].includes(op)) result.error = 'Unsupported operation';
    else
        result.value = {
            group: op,
            values:
                mode === 'empty'
                    ? {}
                    : {
                          VehicleSpeed: row($('speed').value * 100),
                          EngineSpeed: row($('rpm').value / 2),
                          BrkLevel: row(Number($('brake').checked)),
                      },
        };
    const timer = setTimeout(() => {
        timers.delete(timer);
        send('result', result);
    }, +$('delay').value);
    timers.add(timer);
}
addEventListener('message', (e) => {
    if (!token || e.source !== frame.contentWindow || e.origin !== 'null' || e.data?.token !== token) return;
    const d = e.data;
    if (d.kind === 'ready') {
        state = 'ready';
        translate();
        log('ready');
    }
    if (d.kind === 'request') request(d);
    if (d.kind === 'log') log(d.text);
    if (d.kind === 'close') {
        stop();
        frame.src = 'about:blank';
        state = 'stopped';
        translate();
    }
});
translate();
update();
load('/info');
