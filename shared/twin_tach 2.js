'use strict';

// Interpolate the outline between the traced 1,000-rpm points. Each point
// describes the outside edge and the local width of the lens.
function profileAt(points, position) {
    const i = Math.min(points.length - 2, Math.floor(position));
    const t = position - i;
    const prev = points[Math.max(0, i - 1)];
    const next = points[Math.min(points.length - 1, i + 2)];
    const a = points[i], b = points[i + 1];
    return a.map((value, axis) => {
        const m0 = (b[axis] - prev[axis]) / 2, m1 = (next[axis] - value) / 2;
        return value + t * (m0 + t * (3 * (b[axis] - value) - 2 * m0 - m1 +
            t * (2 * (value - b[axis]) + m0 + m1)));
    });
}

function geometry(w) {
    const span = w.bottom - w.top;
    const rows = [];
    for (let y = w.top; y <= w.bottom; y++) {
        const progress = (w.bottom - y) / span;
        const position = progress * (w.profile.length - 1);
        const [left, width] = profileAt(w.profile, position);
        const mark = Math.round(position);
        const tick = Math.abs(y - (w.bottom - mark * span / 8)) <= (mark % 2 ? 0.85 : 1.55);
        rows.push({y, left, width, tick, major: mark % 2 === 0, rpm: progress * w.max});
    }
    return rows;
}

function paint(w, rows, theme, rpm, redline) {
    const buffer = Buffer.alloc(w.w * w.h * 4);
    const active = theme.bar.low;
    for (const row of rows) {
        const needleDistance = Math.abs(row.rpm - rpm);
        const marker = needleDistance <= 105;
        const filled = row.rpm <= rpm;
        for (let x = Math.max(0, Math.floor(row.left) - 2); x < Math.min(w.w, row.left + row.width + 2); x++) {
            const d = x + 0.5 - row.left;
            const across = Math.max(0, Math.min(d / row.width, 1));
            const rail = Math.abs(d) <= 1.15 || Math.abs(d - row.width) <= 0.8;
            const tick = row.tick && d >= -1 && d < row.width * (row.major ? 0.72 : 0.49);
            const alpha = rail || tick ? 255 : Math.round(Math.max(0, Math.min(d, row.width - d, 1)) * 255);
            if (!alpha) continue;
            const bevel = Math.exp(-Math.pow((across - 0.20) * 6, 2));
            const innerReflection = Math.exp(-Math.pow((across - 0.91) * 15, 2));
            const grey = Math.round(22 + 38 * bevel + 25 * innerReflection);
            let rgb = [grey, grey + 4, grey + 10];
            if (d > 2 && across < 0.53) {
                const near = Math.max(0, 1 - needleDistance / 490);
                const high = row.rpm >= redline;
                const base = (filled ? 133 : 82) + (high ? 46 : 0);
                rgb = [Math.round(base + 34 * bevel + 30 * near),
                    Math.round(23 + 15 * bevel), Math.round(33 + 20 * bevel)];
            }
            if (marker && across > 0.04 && across < 0.88) rgb = active;
            if (rail || tick) rgb = tick ? [237, 239, 244] : [167, 177, 189];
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
