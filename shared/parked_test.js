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
                    this.gearAt = Date.now();
                },
                DataPowerTrain2: (value) => {
                    const selection = value && value.statusGearSelectionDrive;
                    this.selection = selection;
                    this.selectionAt = Date.now();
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

    parkReason(now) {
        const selectorFresh = fresh(this.selectionAt, now, 1600);
        const selectorPark = this.selection === 'P' || this.selection === 3;

        // Some head units only provide DataPowerTrain2. Require an explicit, fresh
        // selector P. NP is ambiguous, and a known primary signal must stay fresh.
        if (this.gearAt === undefined) {
            if (this.selectionAt === undefined) return 'no signal';
            if (!selectorFresh) return 'selector stale (' + describe(this.selection) + ')';
            return selectorPark ? '' : 'not confirmed (selector ' + describe(this.selection) + ')';
        }
        if (!fresh(this.gearAt, now, 1600)) return 'stale (' + describe(this.stage) + ')';
        if (this.stage !== 'P' && this.stage !== 1) return 'not confirmed (' + describe(this.stage) + ')';
        if (selectorFresh && !selectorPark) return 'blocked by selector (' + describe(this.selection) + ')';
        return '';
    }

    reason(now, enabled, demo) {
        if (!enabled) return 'Enable Parked cluster test to start';
        if (demo) return 'Demo data is blocked on the cluster';
        const gear = this.parkReason(now);
        const speed = this.speedAt === undefined ? 'no signal'
            : !fresh(this.speedAt, now, 1600) ? 'stale (' + describe(this.speedValue) + ')'
            : this.stopped ? 'zero confirmed' : 'zero not confirmed (raw ' + describe(this.speedValue) + ')';
        if (gear || speed !== 'zero confirmed') return 'Park: ' + (gear || 'confirmed') + ' | Speed: ' + speed;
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
