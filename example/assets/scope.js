'use strict';
const sdk = window.MzdGuiModule;
let lang = ['en_US', 'ru_RU', 'uk_UA'].indexOf(sdk.language());
const tr = (...words) => words[lang] || words[0];
const set = (id, s) => (document.getElementById(id).textContent = s);
const ctx = document.querySelector('canvas').getContext('2d'),
    samples = [];
let timer,
    epoch = 0;
function poll() {
    const run = epoch;
    sdk.request(
        'current',
        {},
        (error, r) => {
            if (run !== epoch) return;
            const v = r?.values;
            const speed = Number(v?.VehicleSpeed?.[2]) / 100;
            const rpm = Number(v?.EngineSpeed?.[2]) * 2;
            const good = !error && Number.isFinite(speed) && Number.isFinite(rpm);
            set('speed', good ? speed : '—');
            set('rpm', good ? rpm : '—');
            set(
                'status',
                good
                    ? tr('Simulation', 'Симуляция', 'Симуляція')
                    : tr('No data', 'Нет данных', 'Немає даних'),
            );
            set('light', good && v.BrkLevel?.[2] === '1' ? tr('Brake', 'Тормоз', 'Гальмо') : '');
            samples.push(good ? speed : null);
            if (samples.length > 145) samples.shift();
            ctx.clearRect(0, 0, 728, 140);
            ctx.fillStyle = '#213648';
            for (let i = 0; i < 5; i++) ctx.fillRect(0, i * 34 + 1, 728, 1);
            ctx.fillStyle = '#59e8bd';
            samples.forEach((n, i) => {
                if (n !== null) ctx.fillRect(723 - (samples.length - i - 1) * 5, 135 - n / 2, 4, 4);
            });
            timer = setTimeout(poll, 160);
        },
        1500,
    );
}
function stop() {
    epoch++;
    clearTimeout(timer);
}
sdk.onInput((action) => {
    set('key', action);
    return true;
});
sdk.onSuspend(stop);
sdk.onResume(poll);
sdk.onDispose(stop);
sdk.loadLanguage((locale) => {
    lang = ['en_US', 'ru_RU', 'uk_UA'].indexOf(locale);
});
sdk.ready();
poll();
