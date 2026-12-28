# Testing a GUI extension

**English** · [Русский](guide.ru.md) · [Українська](guide.uk.md)

[Overview](../README.md) · [Example](../example/assets/scope.js) · [Agent guide](../AGENTS.md)

## Open an application

1. Run `node server.js` from the repository root with Node 22+. Open [the lab](http://127.0.0.1:8090/) in one browser tab. Use a current browser with folder selection. No build step or internet connection is required after download.
2. Choose **Open folder** and select the directory containing manifest.conf. If the browser asks to upload a folder, proceed only with a trusted, dedicated extension folder. DevLab transfers the manifest and supported assets to its loopback server. The server holds them in memory. **Original app** returns to the startup snapshot.
3. Alternatively start with `node server.js "/path/to/extension"`. The path is a directory, not a ZIP. After edits reselect the folder or restart the server to reread it. **Restart** reloads the in-memory view. Changing language also recreates the view. Ctrl+C ends the server.

## Where the SDK comes from

The default adapter ships in [web/sdk.js](../web/sdk.js). DevLab downloads nothing at startup. To use a trusted JavaScript SDK you already have, choose **Connect SDK** and select the folder containing `sdk.js` and `api.conf`. The vehicle services still use simulated data.

Keep your authorized copy of `lib/gui-runtime` outside the checkout. Select that folder directly or use the commands below. The first runs Signal Scope and the second runs your view.

```sh
node server.js --sdk "/path/to/lib/gui-runtime"
node server.js "/path/to/extension" --sdk "/path/to/lib/gui-runtime"
```

The picker sends only `sdk.js` (up to 256 KiB) and `api.conf` (up to 4 KiB) to the local server. It holds the runtime in memory for this server session. Use one tab on a trusted computer. Other local programs may access the server. **Disconnect SDK** restores the built-in adapter. Switching apps or SDKs clears the event log and custom JSON. Stop the server after testing.

The HTML must reference `/data/integration/mzd-gui-runtime/sdk.js` directly. The displayed API comes from `api=N` in `api.conf`. A warning appears below the manifest’s required level. We tested API 5 with Signal Scope using the CLI. The number alone proves neither compatibility nor authenticity. The following API list describes the built-in adapter.

## Smallest example

Create manifest.conf, assets/index.html and assets/app.js in this order. The script logs the response in SDK activity. The view itself is blank until you add HTML.

```ini
id=example-view
type=gui-extension
gui_api=2
gui_entrypoint=assets/index.html
```

```html
<script src="/data/integration/mzd-gui-runtime/sdk.js"></script>
<script src="app.js"></script>
```

```js
const sdk = window.MzdGuiModule;
sdk.onInput((action, phase) => sdk.log(action + ' ' + phase));
sdk.ready();
sdk.request('current', {}, (error, result) => {
    sdk.log(error || JSON.stringify(result.values));
}, 1500);
```

Use UTF-8, one key per line, no shell expressions. The GUI entry must be HTML under assets/. Optional gui_label or name is used for display. The numeric API level is informational. Supported lowercase extensions are html, js, css, json, png, jpg, jpeg, webp, gif, svg, woff, woff2 and ttf. Keep the package within 1,000 files and 12 MiB, including the manifest (32 KiB maximum). No symlinks. Do not include sensitive data. Treat the frame as a development aid, never a boundary for hostile apps.

## Verify Signal Scope

- Start at 42 km/h and 1,800 RPM. Change speed and brake. The chart and brake label should change. Focus the view and use arrows, N/M, Enter and Escape, or click Commander buttons. OK should display select.
- Pause stops example polling. Resume restarts it. Try Empty, Error or No reply. Expect dashes after the next response or the 1,500 ms example timeout. Return to synthetic data and 60 ms. Expect recovery.
- In JSON mode each request receives the same parsed value. Try `{"values":{"VehicleSpeed":["int",4,"6000"],"EngineSpeed":["int",4,"1000"]}}`. Expect 60 km/h and 2,000 RPM. No physical signal is read.

## SDK subset and troubleshooting

The adapter supports ready, close, log, notify, request, language, loadLanguage, t, onInput, onSuspend, onResume and onDispose. Input uses step. Locales are en_US, ru_RU and uk_UA. Translation uses the supplied fallback. send and setLayout only log. onMessage stores a callback without a native sender. Request arguments are ignored. Synthetic current, fast and compact return group and values. Rows are [type, bytes, RAW string]. VehicleSpeed uses km/h × 100, EngineSpeed uses RPM ÷ 2 and BrkLevel is a synthetic 0 or 1.

Waiting for SDK usually means the script path or ready call is missing. Check the browser console and relative paths. The sandbox restricts storage, network access and native integration. No Lua, shell, resident services, D-Bus, real SMDB or firmware run here. Desktop timing cannot confirm in-car performance. Run `node --test` to check the host and adapter.
