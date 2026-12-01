'use strict';

// Run after python3 kit/tools/build.py g20_sport_plus (the SDK may be the bench stub).
const assert = require('assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { headUnit } = require('../kit/tools/hu-stub');

const stage = path.resolve(__dirname, '../dist/g20_sport_plus');
const javascript = path.join(stage, 'source/javascript');
const Hud = require(path.join(javascript, 'hud'));
const { ClusterRender } = require(path.join(javascript, 'cluster_render_client'));

// Keep the real layer registry and CPU painters. No renderer socket or vehicle is needed.
ClusterRender.prototype._send = function () {};
ClusterRender.prototype._open = function () {
    this.ready = true;
    this.emit('ready');
};

const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'g20-parked-test-'));
process.env.HUD_CLUSTER_SOCKET = path.join(dataDir, 'render.sock');
const errors = [];
const log = { info() {}, warn() {}, error(message) { errors.push(String(message)); } };
const unit = headUnit(stage, { live: true, dataDir, log, sets: { demo: 'off' } });
const hud = new Hud(unit.ctx);

const CC = 'de.bmw.infotainment.checkcontrol.CheckControlMaster';
const TRANSMISSION = 'de.bmw.infrastructure.VehicleInformation';
const feedCheck = (list) => unit.feed(CC, 'basicList', list);
const feedPark = (stage) => unit.feed(TRANSMISSION, 'statusGearboxDrive',
    { statusActualStageDrive: stage, statusActualGearDrive: 'N_OR_P' });
const feedSelector = (selection) => unit.feed(TRANSMISSION, 'DataPowerTrain2',
    { statusGearSelectionDrive: selection });
const feedSpeed = (speed) => unit.feed('de.bmw.infotainment.vehicle.Vehicle2',
    'statusCarSpeed2', { speedVehicleCentreOfGravity: speed });
const mode = (value) => unit.feed('de.bmw.infotainment.drivingexcitement.FES',
    'statusFESVehicleDynamicSwitchHMI', { actualValueModeDrivingExperience: value });
const wallClock = Date.now;
let now = wallClock();
Date.now = () => now;
const tick = () => hud._tick();

function expectOff(status) {
    tick();
    assert.strictEqual(hud.activeName, 'off');
    assert.strictEqual(hud._layerRefs().length, 0);
    if (status) assert.strictEqual(hud.statusText(), status);
}

function expectMode(layout) {
    tick();
    assert.strictEqual(hud.activeName, layout);
    assert(hud.widgets.has('gear') && hud.widgets.has('drive_mode') && hud.widgets.has('speed'));
    assert(hud._layerRefs().length > 0);
    const counts = hud.clients.map((client) =>
        [...client.layers.values()].filter((layer) => ['image', 'effect', 'text'].indexOf(layer.kind) !== -1).length);
    assert(counts.every((count) => count <= 8));
    assert(hud.pixelBytes < 16 * 1024 * 1024);
}

let success = false;
try {
    hud.start();
    mode(4);
    expectOff('Enable Parked cluster test to start');
    unit.settings.values.parkedTest = true;
    expectOff('Park: no signal | Speed: no signal');
    feedSelector('P');
    expectOff('Park: confirmed | Speed: no signal');
    feedSpeed(0);
    expectOff('Park and zero confirmed | Check Control: no signal');
    feedCheck([]);
    expectMode('twin_comfort');
    feedSelector('NP');
    expectOff('Park: not confirmed (selector NP) | Speed: zero confirmed');
    feedSelector(3);
    expectMode('twin_comfort');
    now += 1700;
    feedSpeed(0);
    expectOff('Park: selector stale (3) | Speed: zero confirmed');
    feedSelector('P');
    expectMode('twin_comfort');
    feedPark('P');
    for (const [raw, layout] of [[7, 'twin_eco'], [4, 'twin_comfort'], [1, 'twin_sport'],
        [2, 'twin_sport_plus'], [4, 'twin_comfort']]) {
        mode(raw);
        expectMode(layout);
    }
    for (const left of ['gmeter', 'tyres', 'engine', 'music']) {
        for (const right of ['gmeter', 'tyres', 'engine', 'music']) {
            unit.settings.values.twinLeft = left;
            unit.settings.values.twinRight = right;
            hud._rebuild();
            expectMode('twin_comfort');
            assert(hud.widgets.has('left_panel_' + left));
            assert(hud.widgets.has('right_panel_' + right));
        }
    }
    now += 300;
    unit.feed('de.bmw.infotainment.vehicle.CDS', 'statusEngineSpeed2', { actualValueRPMEngineCrankshaft: 3200 });
    assert.strictEqual(hud.car.data().rpm, 800);
    assert.strictEqual(hud.car.data().speed, 0);
    assert.strictEqual(hud.car.data().stage, 'P');
    feedSelector('R'); expectOff('Park: blocked by selector (R) | Speed: zero confirmed');
    feedPark('P'); expectOff('Park: blocked by selector (R) | Speed: zero confirmed');
    feedSelector('P'); expectMode('twin_comfort');
    feedPark('N'); expectOff();
    feedPark('P'); expectMode('twin_comfort');
    feedSpeed(64); expectOff('Park: confirmed | Speed: zero not confirmed (raw 64)');
    feedSpeed(0); expectMode('twin_comfort');
    mode(255); expectOff();
    mode(4); expectMode('twin_comfort');
    feedCheck([{ ccmId: 1, activeState: 'AKTIV' }]); expectOff();
    feedCheck({}); expectOff('Park and zero confirmed | Check Control: active or unknown');
    feedCheck([]); expectMode('twin_comfort');
    unit.feed('de.bmw.infotainment.KombiInterface_2', 'newCCMessage', {});
    expectOff();
    now += 5100;
    feedPark(1); feedSpeed(0); feedCheck([]);
    expectMode('twin_comfort');
    now += 1700;
    expectOff();
    feedPark(1); feedSpeed(0); feedCheck([]);
    expectMode('twin_comfort');
    now += 2300;
    feedPark(1); feedSpeed(0);
    expectOff();
    feedCheck([]);
    expectMode('twin_comfort');
    unit.feed('de.bmw.infrastructure.VehicleCondition', 'VehicleCondition', { statusConditionVehicle: 12 });
    expectOff();
    assert.deepStrictEqual(errors, []);
    console.log('Four mode transitions, 16 panel pairs and parked fallback checks passed.');
    success = true;
} finally {
    Date.now = wallClock;
    hud.stop();
    fs.rmSync(dataDir, { recursive: true, force: true });
}
if (success) process.exit(0);
