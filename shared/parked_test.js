'use strict';

const VEHICLE = 'de.bmw.infotainment.vehicle.Vehicle2';
const TRANSMISSION = 'de.bmw.infrastructure.VehicleInformation';
const CHECK_CONTROL = 'de.bmw.infotainment.checkcontrol.CheckControlMaster';
const KOMBI = 'de.bmw.infotainment.KombiInterface_2';

function fresh(at, now, windowMs) {
    return Number.isFinite(at) && now >= at && now - at <= windowMs;
}

class ParkedTest {
    watches() {
        return {
            [VEHICLE]: {
                $pollMs: 750,
                $pollMaxAgeMs: 500,
                statusCarSpeed2: (value) => {
                    this.stopped = !!value && value.speedVehicleCentreOfGravity === 0;
                    this.speedAt = Date.now();
                },
            },
            [TRANSMISSION]: {
                $pollMs: 750,
                $pollMaxAgeMs: 500,
                statusGearboxDrive: (value) => {
                    const stage = value && value.statusActualStageDrive;
                    this.park = stage === 'P' || stage === 1;
                    this.gearAt = Date.now();
                },
                DataPowerTrain2: (value) => {
                    const selection = value && value.statusGearSelectionDrive;
                    if (selection === 'P' || selection === 3) return;
                    this.park = false;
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
        if (!this.park || !fresh(this.gearAt, now, 1600) ||
            !this.stopped || !fresh(this.speedAt, now, 1600)) return 'Waiting for fresh Park and zero-speed signals';
        if (!this.clear || !fresh(this.checkAt, now, 2200) ||
            (this.alertAt !== undefined && (now - this.alertAt < 5000 || this.checkAt <= this.alertAt))) {
            return 'Waiting for clear BMW Check Control status';
        }
        return '';
    }
}

module.exports = ParkedTest;
