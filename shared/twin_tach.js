'use strict';

/** Prepare each row of a bowed tachometer blade. Coordinates are relative to
 * the image layer. The right blade uses the same rows in reverse horizontally. */
function geometry(w) {
    const span = w.bottom - w.top;
    const rows = [];
    for (let y = w.top; y <= w.bottom; y++) {
        const dy = y - w.bend;
        const distance = Math.sqrt(dy * dy + w.round * w.round) - w.round;
        const left = w.edge + (dy < 0 ? w.upperCurve : w.lowerCurve) * distance;
        const progress = (w.bottom - y) / span;
        const width = w.band - 15 * progress + 12 * Math.exp(-dy * dy / 18000);
        const mark = Math.round(progress * 8);
        const tick = Math.abs(y - (w.bottom - mark * span / 8)) <= (mark % 2 ? 1 : 2);
        rows.push({ y, left, width, tick, rpm: progress * w.max });
    }
    return rows;
}

function paint(w, rows, theme, rpm, redline) {
    const buffer = Buffer.alloc(w.w * w.h * 4);
    const red = theme.bar.high;
    const active = theme.bar.low;
    for (const row of rows) {
        const marker = Math.abs(row.rpm - rpm) <= 190;
        const filled = row.rpm <= rpm;
        for (let x = Math.max(0, Math.floor(row.left) - 2); x < Math.min(w.w, row.left + row.width + 2); x++) {
            const d = x + 0.5 - row.left;
            const across = Math.max(0, Math.min(d / row.width, 1));
            const rail = Math.abs(d) <= 1.5 || Math.abs(d - row.width) <= 1;
            const tick = row.tick && d >= -1 && d < Math.min(row.width, 28);
            const alpha = rail || tick ? 255 : Math.round(Math.max(0, Math.min(d, row.width - d, 1)) * 255);
            if (!alpha) continue;
            const glass = Math.round((filled ? 75 : 54) * (1 - across * 0.65));
            let rgb = [glass, glass + 5, glass + 12];
            if (marker) rgb = active;
            if (row.rpm >= redline && d > 5 && d < 11) rgb = red;
            if (rail || tick) rgb = tick ? [239, 241, 244] : [178, 186, 199];
            const offset = (row.y * w.w + (w.mirror ? w.w - 1 - x : x)) * 4;
            buffer[offset] = rgb[0];
            buffer[offset + 1] = rgb[1];
            buffer[offset + 2] = rgb[2];
            buffer[offset + 3] = alpha;
        }
    }
    return buffer;
}

module.exports = { geometry, paint };
