# G20 Sport Plus Cluster

An MGU Store app for the BMW G20 with iDrive 7 and a compatible digital instrument cluster. The display switches automatically with the car's drive mode.

| Driving mode | Default display |
| --- | --- |
| Eco Pro | Minimal. Large speed, gear and a slim fuel gauge. |
| Comfort | Cruise. Soft white readouts with speed, gear and engine temperatures. |
| Sport / Sport Individual | Vector. Angled gauges with a segmented tachometer and engine readouts. |
| Sport Plus | Apex. M-inspired performance view with a wide tachometer, large gear, speed and tyre data. |
| Mode unavailable or unrecognised | Factory cluster. |

The default units are mph and °F. The app leaves room for the factory bottom strip. The G20 mode switch uses the existing iDrive FES signal and treats Sport Expert (value 2) as Sport Plus.

## Add to MGU Store

1. Publish the repository to a GitHub account or organisation. Use a fresh repository that MGU Store can read. Place the contents of this archive at the root, with `mgu-repo.json` and `apps/` next to each other.
2. In MGU Store, install **cluster-render** from the source `robertnisipeanu/idrive-apps` if it is missing.
3. In MGU Store, open **Settings → Add source**, enter the GitHub owner and repository in the form `owner/repository`, then install **G20 Sport Plus Cluster**.
4. Turn off any other full-cluster overlay before testing. In the app, confirm **Follow driving mode** is enabled. If you installed version 1.0.0, your choices may carry over. Set the four layouts to the values in the table to get the new defaults.

## Parked check and rollback

Test while parked. Cycle through Eco Pro, Comfort, Sport and Sport Plus, then press Comfort again. Confirm each layout appears as listed above. Check the stock warnings and other essential information before relying on the display. On the app's settings page, the drive mode check shows the value reported by the head unit. Firmware and cluster compatibility still need verification on the car.

If the overlay behaves unexpectedly, turn off **Follow driving mode** and set the manual **Theme** to **Off** while parked or uninstall **G20 Sport Plus Cluster** from MGU Store.

## Development

Run `node bench/server.js` in a local environment that permits Unix sockets and open `http://localhost:8078`. The simulator uses the same app build with a stub SDK. Use its mode buttons to test Comfort, Sport, Sport Plus and Eco Pro. MGU Store builds the installable app using the head unit's SDK.

Based on [bimmer-lab/apps](https://github.com/bimmer-lab/apps) at commit `bfecc14c23053159a461fe39f8977fa9686d66bf`. See [LICENSE](LICENSE) and the app's [NOTICE](apps/g20_sport_plus/NOTICE) for attribution.
