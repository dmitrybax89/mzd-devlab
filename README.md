# MZD DevLab

**English** · [Русский](README.ru.md) · [Українська](README.uk.md)

A local desktop workbench for developers of Mazda Connect GUI extensions. Open your own HTML view, exercise Commander input, simulate service responses and inspect SDK events in a browser. The included Signal Scope example needs no car, USB drive, recordings, firmware or proprietary SDK.

## Start in one command

Install Node.js 22 or newer. From the repository root run

```sh
node server.js
```

Open [127.0.0.1:8090](http://127.0.0.1:8090/). Signal Scope should show 42 km/h and 1,800 RPM. Move a slider or click **OK**. Select **Open folder** to try a trusted extension containing `manifest.conf` and `assets/`. Stop the server with Ctrl+C. No npm install is required.

## Where the SDK comes from

The default adapter ships in [web/sdk.js](web/sdk.js). DevLab downloads nothing at startup. To use a trusted JavaScript SDK you already have, choose **Connect SDK** and select the folder containing `sdk.js` and `api.conf`. The vehicle services still use simulated data.

![Signal Scope with a local API 5 SDK and synthetic speed and RPM](docs/images/overview.jpg)

Signal Scope with a local API 5 SDK and synthetic speed and RPM.

## Who can use it

**Extension authors** can try a layout at the head unit’s native resolution before copying a build to USB. Check whether three-digit speeds fit, translated labels overlap or focus gets lost when navigating with the Commander.

**Testers and maintainers** can reproduce a bug with the same inputs on different computers. Include the app revision, language, response mode, delay, JSON and expected screen in a bug report. A contributor can then repeat the case without access to the vehicle.

## Reference vehicle and test coverage

The project grew out of testing a dashboard extension on a North American Mazda6. **DevLab runs on a computer.** The car below was used for the extension and the original observations. DevLab itself was never installed on the head unit.

| Reference | Configuration |
| --- | --- |
| Vehicle | 2016 Mazda6 Grand Touring (GT), North America |
| Powertrain | 2.5 L naturally aspirated gasoline engine, 6-speed automatic |
| Infotainment | First-generation Mazda Connect (MZD Connect), CMU firmware `74.00.324 NA N` |
| Extension environment | MZD v74 Tweaks `2.0.0`, reference extension manifest `gui_api=2` |
| Display and input | 800 × 480, touchscreen and Commander knob |

| Where | What was checked |
| --- | --- |
| Reference vehicle | The owner ran the dashboard extension and observed missing clock data and intermittent response to light brake presses. These are observations from one car. |
| Separate private desktop setup | The vehicle’s exported GUI and local JS SDK were used to check launching the extension from Applications and passing the status-bar time to it through a test bridge. Those files and that bridge are outside the public package. |
| Public DevLab 0.1.0 | On macOS with Node.js 26.15.0, Signal Scope displayed synthetic values in English, Russian and Ukrainian. We checked Commander selection, an error response and recovery with custom JSON. Automated tests also covered replacing an extension and rejecting invalid packages. |

## Try a repeatable failure in under a minute

1. With Signal Scope open, select **Error**. Speed and RPM should change to dashes. This tests whether a view keeps showing stale data.
2. Select **JSON** and paste the example below. Expect **60 km/h and 2,000 RPM**. The example divides the raw speed by 100 and doubles the raw engine speed.
3. Return to **Synthetic data** and toggle **Brake**. Only the simulated on/off state changes. Measuring the real pedal threshold or response time still requires a vehicle.

```json
{
  "values": {
    "VehicleSpeed": ["int", 4, "6000"],
    "EngineSpeed": ["int", 4, "1000"]
  }
}
```

With **No reply**, the log shows dropped requests and the display clears stale readings after 1.5 seconds.

![With **No reply**, the log shows dropped requests and the display clears stale readings after 1.5 seconds.](docs/images/timeout.jpg)

## What works

- An 800 × 480 view, keyboard and on-screen controls, pause, resume and restart.
- Synthetic speed, RPM and brake level, custom JSON, configurable delay, empty results, errors and lost replies.
- English, Russian and Ukrainian controls and example. The app supplies its own translations.

The adapter implements part of the JS view SDK. An accepted manifest does not guarantee compatibility. Native services, vehicle hardware, installations and the stock GUI are outside scope. Use trusted packages only. There is no official affiliation with Mazda.

[User guide and API](docs/guide.md) · [Contributor and agent instructions](AGENTS.md)
