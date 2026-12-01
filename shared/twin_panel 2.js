'use strict';

const data = require('./hud_data');

function art(w) {
    const pixels = Buffer.from(data.json('art/' + w.art + '.json').rgba || '', 'base64');
    if (pixels.length !== w.w * w.h * 4) throw new Error('Invalid Twin artwork: ' + w.art);
    return pixels;
}

function dialPixel(buffer, w, y, x, rgb, alpha) {
    const offset = (y * w + x) * 4;
    if (alpha === 255 || buffer[offset + 3] === 0) {
        buffer[offset] = rgb[0];
        buffer[offset + 1] = rgb[1];
        buffer[offset + 2] = rgb[2];
        buffer[offset + 3] = alpha;
    } else {
        const a = alpha / 255;
        const under = buffer[offset + 3] / 255 * (1 - a);
        const coverage = a + under;
        for (let k = 0; k < 3; k++) buffer[offset + k] = Math.round((rgb[k] * a + buffer[offset + k] * under) / coverage);
        buffer[offset + 3] = Math.round(coverage * 255);
    }
}

function paintDial(w, buffer, value) {
    const dial = w.dial, profile = dial.profile;
    const top = profile[0][0], bottom = profile[profile.length - 1][0];
    let segment = 0;
    for (let y = top; y <= bottom; y++) {
        while (y > profile[segment + 1][0]) segment++;
        const a = profile[segment], b = profile[segment + 1];
        const t = (y - a[0]) / (b[0] - a[0]);
        const left = a[1] + t * (b[1] - a[1]);
        const width = a[2] + t * (b[2] - a[2]);
        const progress = (bottom - y) / (bottom - top);
        const glow = value >= 0 ? Math.max(0, 1 - Math.abs(value - progress) / 0.14) : 0;
        const hot = dial.mirror ? progress > 0.87 : progress < 0.17;
        const cold = dial.mirror && progress < 0.13;
        const tick = Math.min(progress, Math.abs(progress - 0.5), 1 - progress) < 0.009;
        for (let x = Math.floor(left) - 1; x < left + width + 1; x++) {
            const d = x + 0.5 - left;
            const u = Math.max(0, Math.min(1, d / width));
            const outer = d < 2.5;
            const inner = width - d < 1.8;
            const alpha = Math.round(255 * Math.max(0, Math.min(1, d + 0.5, width - d + 0.5)));
            if (!alpha) continue;
            const chrome = Math.exp(-Math.pow((u - 0.18) * 7, 2));
            const hatch = Math.round((y + 2 * x) / 3) % 2 === 0 && u > 0.17 && u < 0.34 ? 15 : 0;
            const light = Math.round(26 + 103 * chrome + hatch + (progress <= value ? 41 : 0));
            let rgb = [light, light + 4, light + 11];
            if (hot && u > 0.34 && u < 0.88) rgb = [132, 26, 38];
            if (cold && u > 0.34 && u < 0.88) rgb = [38, 74, 120];
            if (glow && u > 0.35 && u < 0.97) rgb = [Math.round(129 + 91 * glow), 30, 43];
            if (outer) rgb = [211, 216, 223];
            if (inner) rgb = [125, 136, 151];
            if (tick && u < 0.52) rgb = [235, 236, 239];
            dialPixel(buffer, w.w, y, dial.mirror ? w.w - 1 - x : x, rgb, alpha);
        }
    }
}

function paint(w, base, value, acceleration) {
    const pixels = Buffer.from(base);
    const dot = (x, y, shade, marker) => {
        if (x < 0 || y < 0 || x >= w.w || y >= w.h) return;
        const offset = (y * w.w + x) * 4;
        pixels[offset] = marker ? 205 : shade;
        pixels[offset + 1] = marker ? 38 : shade;
        pixels[offset + 2] = marker ? 50 : Math.min(255, shade + 5);
        pixels[offset + 3] = 255;
    };
    if (w.dial) paintDial(w, pixels, value);
    if (w.gmeter && acceleration) {
        const g = w.gmeter;
        const magnitude = Math.sqrt(acceleration[0] ** 2 + acceleration[1] ** 2);
        const scale = g.radius / Math.max(g.limit, magnitude);
        const cx = Math.round(g.x + acceleration[0] * scale);
        const cy = Math.round(g.y + acceleration[1] * scale);
        for (let y = -8; y <= 8; y++) {
            for (let x = -8; x <= 8; x++) {
                if (x * x + y * y <= 64) dot(cx + x, cy + y, 0, true);
            }
        }
    }
    return pixels;
}

module.exports = { art, paint };
