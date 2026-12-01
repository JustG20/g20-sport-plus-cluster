"""Generate the four Twin layouts and their raster panel artwork."""

import base64
import json
import math
from pathlib import Path

from PIL import Image, ImageDraw

from bake_fonts import bake

LAYOUTS = (
    ("twin_eco", "Twin Eco Pro"),
    ("twin_comfort", "Twin Comfort"),
    ("twin_sport", "Twin Sport"),
    ("twin_sport_plus", "Twin Sport Plus"),
)
PANEL_W, PANEL_H = 604, 490


# Local panel rows, traced separately for the fuel and oil gauges. Each row
# describes the outside edge and lens width; oil is drawn in a reflected frame.
FUEL_PROFILE = [
    [286, 59, 17], [293, 43, 25], [309, 30, 24], [328, 24, 22],
    [350, 28, 21], [376, 44, 22], [405, 66, 23], [430, 92, 50],
    [450, 123, 66], [462, 144, 39], [467, 154, 24],
]
OIL_PROFILE = [
    [276, 86, 44], [285, 72, 68], [301, 61, 33], [323, 59, 22],
    [347, 64, 24], [375, 78, 24], [402, 101, 34], [428, 127, 61],
    [449, 158, 69], [462, 182, 45], [466, 194, 28],
]


def write_art(path, width, height, paint):
    scale = 3
    image = Image.new("RGBA", (width * scale, height * scale))
    draw = ImageDraw.Draw(image)

    def polygon(points, fill):
        draw.polygon([(round(x * scale), round(y * scale)) for x, y in points], fill=fill)

    def line(points, fill, size=1):
        draw.line([(round(x * scale), round(y * scale)) for x, y in points],
                  fill=fill, width=max(1, round(size * scale)), joint="curve")

    def inset(points):
        mask = Image.new("L", image.size)
        ImageDraw.Draw(mask).polygon([(round(x * scale), round(y * scale)) for x, y in points], fill=255)
        gradient = Image.new("RGBA", (1, height * scale))
        for y in range(height * scale):
            blend = (1 - y / (height * scale)) ** 2
            grey = round(6 + 17 * blend)
            gradient.putpixel((0, y), (grey, grey + 2, grey + 5, 255))
        image.paste(gradient.resize(image.size), (0, 0), mask)

    paint(polygon, line, inset)
    rgba = image.resize((width, height), Image.Resampling.LANCZOS).tobytes()
    path.write_text(json.dumps({"rgba": base64.b64encode(rgba).decode("ascii")}) + "\n")


def panel_art(mirror, kind):
    def paint(polygon, line, inset):
        # The rounded insert follows the bow of the tach blade at its inner edge.
        path = [(426, 10)]
        for start, p1, p2, end in [
            ((426, 10), (275, 11), (135, 73), (73, 171)),
            ((73, 171), (29, 231), (55, 305), (98, 365)),
            ((98, 365), (125, 395), (222, 416), (466, 425)),
            ((466, 425), (414, 339), (364, 257), (376, 196)),
            ((376, 196), (387, 130), (429, 66), (461, 22)),
            ((461, 22), (465, 15), (451, 9), (426, 10)),
        ]:
            for i in range(1, 21):
                t = i / 20
                u = 1 - t
                path.append(tuple(u**3 * a + 3 * u*u*t * b + 3 * u*t*t * c + t**3 * d
                                  for a,b,c,d in zip(start, p1, p2, end)))
        path = [(560 - x, y) if mirror else (x + 44, y) for x, y in path]
        inset(path)
        line(path, (45, 49, 54, 255), 1.05)
        line(path[:21], (58, 62, 69, 255), 1.5)
        if kind == "tyres":
            cx = 288 if mirror else 263
            # Tyre readings surround the silhouette at the centre of the panel.
            car = [(291, 195), (302, 185), (322, 185), (333, 195),
                   (336, 248), (325, 259), (299, 259), (288, 248), (291, 195)]
            car = [(x+cx-312, y) for x,y in car]
            line(car, (114, 120, 130, 255), 2)
            line([(cx-20, 205), (cx+20, 205)], (94, 100, 110, 255), 2)
            line([(cx-22, 242), (cx+22, 242)], (94, 100, 110, 255), 2)
            for x in (cx-27, cx+27):
                for y in (201, 239):
                    line([(x, y), (x, y+11)], (93, 99, 109, 255), 3.5)
        elif kind == "gmeter":
            cx, cy = (323 if mirror else 281), 214
            for radius, width, ink, segments in (
                (129, 2.0, 99, [(8, 264), (276, 368)]),
                (86, 5.0, 141, [(9, 76), (101, 168), (191, 249), (291, 348)]),
            ):
                for first, last in segments:
                    points = [(cx + radius * math.cos(math.radians(a)),
                               cy + radius * math.sin(math.radians(a))) for a in range(first, last + 1)]
                    line(points, (ink, ink + 3, ink + 8, 255), width)
            for start, end in [((cx-141,cy),(cx+141,cy)),((cx,cy-140),(cx,cy+140))]:
                line([start,end], (118, 121, 127, 255), 1.5)
    return paint


def mark_art(polygon, line, inset):
    for i, color in enumerate(((90, 174, 227, 255), (38, 80, 156, 255), (199, 35, 49, 255))):
        x = i * 13 + 2
        polygon([(x+6, 2), (x+18, 2), (x+12, 21), (x, 21)], color)


def divider_art(polygon, line, inset):
    line([(10, 4), (484, 4)], (120, 124, 132, 255), 1.7)
    for x in (12, 460):
        line([(x, 4), (x+22, 4)], (221, 224, 229, 255), 3.3)


def widget(name, kind, x, y, width, height, **options):
    return dict(id=name, type=kind, x=x, y=y, w=width, h=height, **options)


def text(name, x, y, width, height, value, font, color="fg", align="center"):
    layer = 5 if x < 735 else 7 if x > 1185 else 6
    return widget(name, "text", x, y, width, height, z=layer, text=value,
                  font=font, color=color, align=align)


def make_layout(key, name):
    blade = dict(top=27, bottom=502, max=8000, profile=[
        [165, 49], [117, 45], [78, 45], [49, 47], [33, 48],
        [39, 46], [70, 42], [119, 36], [171, 29],
    ])
    widgets = [
        widget("backdrop", "fill", 0, 0, 1920, 636, z=0, color="bg"),
        widget("center_mark", "twinPanel", 870, 89, 52, 24, z=6, art="twin_mark"),
        text("model", 922, 85, 140, 31, "M340i", "v_label", align="left"),
        text("drive_mode", 835, 135, 250, 32, name.replace("Twin ", "").upper(), "head", "accent"),
        widget("center_divider", "twinPanel", 713, 381, 494, 10, z=6, art="twin_divider"),
        widget("tach_left", "twinTach", 470, 71, 265, 510, z=2, own=True, **blade),
        widget("tach_right", "twinTach", 1185, 71, 265, 510, z=2, own=True, mirror=True, **blade),
        text("gear", 735, 264, 450, 104, "{{gear}}", "twin_gear"),
        dict(text("speed", 851, 402, 218, 76, "{{speed}}", "twin_speed"), fit=["m_speed"]),
        text("speed_unit", 1072, 420, 100, 29, "{{u:speedLc}}", "m_tiny", "dim", "left"),
        text("speed_secondary", 858, 480, 204, 47, "{{speed2}}", "twin_secondary"),
        text("speed_secondary_unit", 1064, 492, 100, 29, "{{u:speed2Lc}}", "m_tiny", "dim", "left"),
        text("rpm_unit", 1189, 596, 230, 29, "1/min x1000", "m_tiny", "dim"),
    ]
    for rpm in (0, 2, 4, 6, 8):
        edge, width = blade["profile"][rpm]
        x = 470 + edge + width + 9
        y = 71 + round(blade["bottom"] - rpm * (blade["bottom"] - blade["top"]) / 8) - 18
        widgets.extend([
            text("tach_left_" + str(rpm), x, y, 40, 38, str(rpm), "m_num"),
            text("tach_right_" + str(rpm), 1920 - x - 40, y, 40, 38, str(rpm), "m_num"),
        ])
    for side, mirror, origin in (("Left", False, 92), ("Right", True, 1268)):
        cx = 341 if mirror else 219
        center = origin + cx
        dial = dict(signal="oil" if mirror else "fuel", range=[50, 150] if mirror else [0, 1],
                    profile=OIL_PROFILE if mirror else FUEL_PROFILE, mirror=mirror)
        groups = {
            "gmeter": [
                text("g_outer", center-45+(-18 if mirror else 18), 207, 90, 25, "1.2g", "v_label", "dim"),
                text("g_inner", center-45+(-18 if mirror else 18), 243, 90, 25, "0.8g", "v_label", "dim"),
            ],
            "tyres": [
                text("tyre_pressure_unit", center-66, 219, 132, 25, "{{u:pressure}}", "v_label", "dim"),
                text("tyre_temp_unit", center-66, 244, 132, 25, "{{u:temp}}", "v_label", "dim"),
            ],
            "engine": [
                text("oil_label", center-145, 254, 290, 26, "OIL TEMPERATURE", "v_label", "dim"),
                text("oil_readout", center-145, 285, 290, 45, "{{oil}} {{u:temp}}", "b_val"),
                text("coolant_label", center-145, 363, 290, 26, "COOLANT", "v_label", "dim"),
                text("coolant_readout", center-145, 394, 290, 45, "{{coolant}} {{u:temp}}", "b_val"),
            ],
            "music": [
                text("music_label", center-146, 258, 292, 26, "NOW PLAYING", "v_label", "dim"),
                dict(text("track_title", center-146, 309, 292, 45, "{{twinTrack}}", "b_val"), ellipsis=True),
                dict(text("track_artist", center-146, 366, 292, 30, "{{mediaArtist}}", "v_label", "dim"), ellipsis=True),
            ],
        }
        if mirror:
            for label in groups["tyres"]:
                label["x"] -= 53
        for corner, offset, y in [("FL", -108, 272), ("FR", 26, 272), ("RL", -108, 354), ("RR", 26, 354)]:
            offset -= 53 if mirror else 0
            groups["tyres"].extend([
                text("tyre_pressure_" + corner, center+offset, y, 82, 29,
                     "{{tyreP:" + corner + "}}", "head"),
                text("tyre_temp_" + corner, center+offset, y+30, 82, 26,
                     "{{tyreT:" + corner + "}}", "v_label", "dim"),
            ])
        for kind, group in groups.items():
            toggle = "twin" + side + "=" + kind
            art_kind = "plain" if kind in ("engine", "music") else kind
            panel = widget("panel_" + kind, "twinPanel", origin if mirror else origin-44, 133, PANEL_W, PANEL_H,
                           z=1, own=True, art="twin_" + side.lower() + "_" + art_kind, dial=dial)
            if kind == "gmeter":
                panel["gmeter"] = dict(x=cx+(-18 if mirror else 62), y=214, radius=129, limit=1.2)
            for item in [panel, *group]:
                item["id"] = side.lower() + "_" + item["id"]
                item["toggle"] = toggle
                widgets.append(item)
    widgets.extend([
        text("fuel_full", 117, 428, 48, 28, "1", "twin_dial"),
        text("fuel_half", 117, 495, 64, 28, "1/2", "twin_dial"),
        text("fuel_empty", 190, 549, 42, 27, "0", "twin_dial"),
        text("oil_hot", 1757, 432, 72, 28, "{{temp:150}}", "twin_dial"),
        text("oil_mid", 1685, 491, 87, 28, "{{temp:100}}", "twin_dial"),
        text("oil_cold", 1657, 548, 88, 28, "{{temp:50}}", "twin_dial"),
        widget("fuel_icon", "icon", 106, 560, 24, 25, z=5, icon="fuel", color="dim"),
        widget("oil_icon", "icon", 1809, 572, 31, 22, z=7, icon="oilcan", color="dim"),
        text("oil_unit", 1788, 547, 45, 25, "{{u:temp}}", "v_label", "dim"),
    ])
    return dict(schemaVersion=2, name=name, theme=key, packWaste=14, widgets=widgets)


if __name__ == "__main__":
    hud = Path(__file__).resolve().parent.parent / "apps/g20_sport_plus/hud"
    for name, size, chars, stretch in (
        ("twin_gear", 109, "PRNDSM-0123456789", 1.30),
        ("twin_speed", 69, "-0123456789", 1.22),
        ("twin_secondary", 50, "-0123456789", 1.16),
        ("twin_dial", 28, "0123456789/ -", 1.12),
    ):
        bake(hud / "fonts", name, "Orbitron[wght].ttf", size, chars, stroke=1, weight="Black", subs={"0": "O"}, width_scale=stretch)
    art = hud / "art"
    art.mkdir(exist_ok=True)
    for side, mirror in (("left", False), ("right", True)):
        for kind in ("plain", "gmeter", "tyres"):
            write_art(art / ("twin_" + side + "_" + kind + ".json"), PANEL_W, PANEL_H, panel_art(mirror, kind))
    write_art(art / "twin_mark.json", 52, 24, mark_art)
    write_art(art / "twin_divider.json", 494, 10, divider_art)
    for spec in LAYOUTS:
        (hud / "layouts" / (spec[0] + ".json")).write_text(json.dumps(make_layout(*spec), indent=2) + "\n")
