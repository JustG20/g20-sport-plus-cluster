'use strict';

const VEHICLE = 'de.bmw.infotainment.vehicle.Vehicle2';
const TRANSMISSION = 'de.bmw.infrastructure.VehicleInformation';
const CHECK_CONTROL = 'de.bmw.infotainment.checkcontrol.CheckControlMaster';
const KOMBI = 'de.bmw.infotainment.KombiInterface_2';

function fresh(at, now, windowMs) {
    return Number.isFinite(at) && now >= at && now - at <= windowMs;
}

function describe(value) {
    if (typeof value === 'string') return value.slice(0, 24);
    return Number.isFinite(value) ? String(value) : 'invalid';
}

class ParkedTest {
    watches() {
        return {
            [VEHICLE]: {
                $pollMs: 750,
                $pollMaxAgeMs: 500,
                statusCarSpeed2: (value) => {
                    this.speedValue = value && value.speedVehicleCentreOfGravity;
                    this.stopped = this.speedValue === 0;
                    this.speedAt = Date.now();
                },
            },
            [TRANSMISSION]: {
                $pollMs: 750,
                $pollMaxAgeMs: 500,
                statusGearboxDrive: (value) => {
                    const stage = value && value.statusActualStageDrive;
                    this.stage = stage;
                    this.park = stage === 'P' || stage === 1;
                    this.parkBlockedBySelection = false;
                    this.gearAt = Date.now();
                },
                DataPowerTrain2: (value) => {
                    const selection = value && value.statusGearSelectionDrive;
                    this.lastSelection = describe(selection);
                    if (selection === 'P' || selection === 3) return;
                    this.park = false;
                    this.parkBlockedBySelection = true;
                    this.blockingSelection = selection;
                },
            },
            [CHECK_CONTROL]: {
                $pollMs: 850,
                $pollMaxAgeMs: 500,
                basicList: (value) => {
                    this.clear = Array.isArray(value) && value.every((message) =>
                        message && message.ccmId !== undefined &&
                        (message.activeState === 1 || message.activeState === 'INAKTIV'));
                    this.checkAt = Date.now();
                },
            },
            [KOMBI]: {
                newCCMessage: () => { this.alertAt = Date.now(); },
            },
        };
    }

    reason(now, enabled, demo) {
        if (!enabled) return 'Enable Parked cluster test to start';
        if (demo) return 'Demo data is blocked on the cluster';
        const selector = this.lastSelection ? ', selector ' + this.lastSelection : '';
        const gear = this.gearAt === undefined ? 'no signal' + selector
            : !fresh(this.gearAt, now, 1600) ? 'stale (' + describe(this.stage) + selector + ')'
            : this.parkBlockedBySelection ? 'blocked by selector (' + describe(this.blockingSelection) + ')'
            : this.park ? 'confirmed' : 'not confirmed (' + describe(this.stage) + ')';
        const speed = this.speedAt === undefined ? 'no signal'
            : !fresh(this.speedAt, now, 1600) ? 'stale (' + describe(this.speedValue) + ')'
            : this.stopped ? 'zero confirmed' : 'zero not confirmed (raw ' + describe(this.speedValue) + ')';
        if (gear !== 'confirmed' || speed !== 'zero confirmed') return 'Park: ' + gear + ' | Speed: ' + speed;
        if (this.alertAt !== undefined && (now - this.alertAt < 5000 || this.checkAt <= this.alertAt)) {
            return 'Park and zero confirmed | BMW warning received';
        }
        if (this.checkAt === undefined) return 'Park and zero confirmed | Check Control: no signal';
        if (!fresh(this.checkAt, now, 2200)) return 'Park and zero confirmed | Check Control: stale';
        if (!this.clear) return 'Park and zero confirmed | Check Control: active or unknown';

        return '';
    }
}

module.exports = ParkedTest;
