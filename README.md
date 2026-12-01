# G20 Sport Plus Cluster

Version 1.6.2 is an ID7 **parked test build** for the BMW G20. It uses an original M340i-inspired twin-tach layout. Eco Pro, Comfort, Sport, and Sport Plus each have an on-screen label and accent. You can set the left and right panels independently to G-meter, tires, engine temperatures, or music. Values depend on the iDrive signals available on your head unit.

The build starts with its parked overlay off. It needs fresh Park, zero-speed, and clear Check Control signals before it draws. On cars without the primary gearbox reading, a fresh explicit Park from the selector can confirm Park. Leaving Park, moving, receiving a BMW warning, or losing a required signal releases its layers. Missing or unrecognized warning status keeps the overlay off. The BMW bottom strip is kept clear, and active diagnostics and Waze hosting are disabled in this build.

## Update an existing GitHub source

1. Unzip the source archive and open your existing repository in Finder from GitHub Desktop.
2. Copy the contents of the extracted `g20-sport-plus-cluster` folder into your repository root. Replace the matching files so `mgu-repo.json` and `apps/` sit at the root.
3. Commit and push through GitHub Desktop. GitHub's desktop-only preview folder can remain in the repository.
4. With the car stationary, check the existing source in MGU Store for version 1.6.2. This app requires the separate **cluster-render** service. The Store builds the source with the head unit SDK.

## Parked validation

Compatibility with a 2021 G20 and visibility of its factory warning indicators have yet to be verified. Keep the vehicle in Park with the parking brake set throughout this check. Avoid running other instrument cluster overlays during the test.

1. Before enabling the overlay, record any messages already present under **CAR → Vehicle status → Check Control messages**.
2. Open **G20 Sport Plus Cluster → Settings**. Verify **Follow driving mode** is on and enable **Parked cluster test**. The status line at the bottom of the app’s Settings tab reports Park, speed, and Check Control. Photograph it if the overlay stays off. Leave the factory display active if the check can't pass.
3. While remaining parked, select Eco Pro, Comfort, Sport, Sport Plus, and then Comfort. Confirm the mode label follows any mode reported by your car. Change each side panel in Settings. Tire data and music depend on the car and media source publishing those values.
4. Turn off **Parked cluster test** and verify BMW's cluster returns. If any new warning appears or the display behaves unexpectedly, turn off the test and uninstall the app. Save the exact message from iDrive if it is available.

## Development

Use the repository's bench SDK stub for local verification. From the repository root, run:

```sh
python3 kit/tools/build.py g20_sport_plus
node bench/test-parked-cluster.js
```

The bench checks drive-mode transitions, both side-panel selectors, and fallback on movement, stale readings, and warning messages. It does not verify the actual cluster compositor, sensors, or warning visibility. The source archive excludes bench-built packages and the SDK stub.

Based on [bimmer-lab/apps](https://github.com/bimmer-lab/apps) at commit `bfecc14c23053159a461fe39f8977fa9686d66bf`. See [LICENSE](LICENSE) and [NOTICE](apps/g20_sport_plus/NOTICE).
