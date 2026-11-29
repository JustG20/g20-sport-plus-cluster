"""Generate the four photo-reference Twin layouts for the G20."""

import json
from pathlib import Path

LAYOUTS = (
    ("twin_eco", "Twin Eco Pro", "range", "fuel"),
    ("twin_comfort", "Twin Comfort", "coolant", "range"),
    ("twin_sport", "Twin Sport", "torque", "power"),
    ("twin_sport_plus", "Twin Sport Plus", "power", "coolant"),
)

# Display tokens, underlying telemetry names, and the bar's usable range.
READOUTS = {
    "coolant": ("COOLANT", "{{coolant}} {{u:temp}}", "coolant", [70, 130]),
    "oil": ("OIL TEMP", "{{oil}} {{u:temp}}", "oil", [70, 130]),
    "boost": ("BOOST", "{{boost}} {{u:boost}}", "boost", [0, 2]),
    "range": ("RANGE", "{{range}} {{u:dist}}", "range", [0, 650]),
    "fuel": ("FUEL", "{{fuelPct}}%", "fuel", [0, 1]),
    "torque": ("TORQUE", "{{torquePct}}%", "torquePct", [0, 100]),
    "power": ("POWER", "{{powerPct}}%", "powerPct", [0, 100]),
}


def widget(name, kind, x, y, width, height, **options):
    return dict(id=name, type=kind, x=x, y=y, w=width, h=height, **options)


def text(name, x, y, width, height, value, font, color="fg", align="center", z=5):
    return widget(name, "text", x, y, width, height, z=z, text=value,
                  font=font, color=color, align=align)


def make_layout(key, name, upper_right, lower_right):
    # Reuse the bimmer-lab panel and corner gauge geometry. The blades use the
    # same outer curve, rasterized on the CPU to avoid GPU precision issues.
    blade = dict(edge=32, top=27, bottom=493, bend=242, round=135,
                 upperCurve=1.0684, lowerCurve=0.5434, band=43, max=8000)
    bars = []
    widgets = [
        widget("backdrop", "mdash", 0, 0, 1920, 660, z=1, referenceTrim=True, card=[170, 550, 180, 54],
               cardTop=[0.00130995, -1.417868, 468.53], cardFill=0.021,
               cardCutR=[700.0, 106.2, 565.9], bladeGap=15,
               blade=dict(xm=528, ym=313, kTop=blade["upperCurve"], kBot=blade["lowerCurve"], round=blade["round"]),
               gaugeL=dict(cx=244, cy=430, r=138, signal="fuel", min=0, max=1),
               gaugeR=dict(cx=1654, cy=430, r=138, signal="oil", min=50, max=150),
               mark=[931, 79, 1.03], line=[752, 357, 1168, 32], segbars=bars, segSlant=3),
        widget("tach_left", "twinTach", 496, 71, 245, 504, z=2, own=True, **blade),
        widget("tach_right", "twinTach", 1179, 71, 245, 504, z=2, own=True, mirror=True, **blade),
        text("gear", 735, 210, 450, 117, "{{gear}}", "m_gear"),
        text("speed", 780, 392, 360, 82, "{{speed}}", "m_speed"),
        text("speed_unit", 1050, 392, 100, 29, "{{u:speedLc}}", "m_tiny"),
        text("drive_mode", 740, 491, 440, 29, "{{mode}}", "m_mid", "dim"),
        text("rpm_unit", 1199, 576, 220, 29, "1/min x1000", "m_tiny", "dim"),
    ]
    for rpm, x, y in [(0, 674, 547), (2, 634, 428), (4, 609, 312), (6, 631, 195), (8, 691, 77)]:
        widgets.extend([
            text("tach_left_" + str(rpm), x, y, 42, 38, str(rpm), "m_num"),
            text("tach_right_" + str(rpm), 1920 - x - 42, y, 42, 38, str(rpm), "m_num"),
        ])
    for number, x, y in [("1", 124, 416), ("1/2", 163, 481), ("0", 236, 532)]:
        widgets.append(text("fuel_mark_" + str(y), x, y, 75, 28, number, "m_gl"))
    for temp, x, y in [(150, 1705, 423), (100, 1664, 481), (50, 1605, 530)]:
        widgets.append(text("oil_mark_" + str(y), x, y, 88, 28, "{{temp:" + str(temp) + "}}", "m_gl"))
    widgets.extend([
        widget("fuel_icon", "icon", 72, 536, 26, 29, z=5, icon="fuel", color="fg"),
        widget("oil_icon", "icon", 1825, 536, 38, 22, z=5, icon="oilcan", color="fg"),
        text("oil_unit", 1800, 492, 60, 29, "{{u:temp}}", "m_tiny"),
    ])
    for i, (sensor, x, y) in enumerate([
        ("oil", 252, 235), ("boost", 252, 353), (upper_right, 1450, 243), (lower_right, 1450, 431)
    ]):
        label, value, signal, limits = READOUTS[sensor]
        bars.append(dict(x=x, y=y+53, w=208, h=7, signal=signal, max=10, range=limits, continuous=True))
        if i < 2:
            icon = "oilcan" if sensor == "oil" else "gauge"
            widgets.append(widget("panel_icon_" + str(i), "icon", x - 37, y + 25, 26, 25,
                                  z=5, icon=icon, color="fg"))
        widgets.extend([
            text("panel_label_" + str(i), x, y, 204, 24, label, "v_label", "dim", "left"),
            text("panel_value_" + str(i), x, y+24, 204, 27, value, "head", "fg", "left"),
        ])
    return dict(schemaVersion=2, name=name, theme=key, packWaste=5, widgets=widgets)


if __name__ == "__main__":
    directory = Path(__file__).resolve().parent.parent / "apps/g20_sport_plus/hud/layouts"
    for spec in LAYOUTS:
        (directory / (spec[0] + ".json")).write_text(json.dumps(make_layout(*spec), indent=2) + "\n")
