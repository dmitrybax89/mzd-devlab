# MZD DevLab

**English** · [Русский](README.ru.md) · [Українська](README.uk.md)

A local desktop workbench for developers of Mazda Connect GUI extensions. Open your own HTML view, exercise Commander input, simulate service responses and inspect SDK events in a browser. The included Signal Scope example needs no car, USB drive, recordings, firmware or proprietary SDK.

## Start in one command

Install Node.js 22 or newer. From the repository root run

```sh
node server.js
```

Open [127.0.0.1:8090](http://127.0.0.1:8090/). Signal Scope should show 42 km/h and 1,800 RPM. Move a slider or click **OK**. Select **Open folder** to try a trusted extension containing `manifest.conf` and `assets/`. Stop the server with Ctrl+C. No npm install is required.

## What works

- An 800 × 480 view, keyboard and on-screen controls, pause, resume and restart.
- Synthetic speed, RPM and brake level, custom JSON, configurable delay, empty results, errors and lost replies.
- English, Russian and Ukrainian controls and example. The app supplies its own translations.

The adapter implements part of the JS view SDK. An accepted manifest does not guarantee compatibility. Native services, vehicle hardware, installations and the stock GUI are outside scope. Use trusted packages only. There is no official affiliation with Mazda.

[User guide and API](docs/guide.md) · [Contributor and agent instructions](AGENTS.md)
