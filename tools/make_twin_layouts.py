"""Generate the four Twin layouts for the G20 instrument cluster."""

import json
from pathlib import Path

LAYOUTS = (
    ("twin_eco", "Twin Eco Pro", 20, 24, ("range", "fuel")),
    ("twin_comfort", "Twin Comfort", 22, 32, ("range", "fuel", "oil", "coolant")),
    ("twin_sport", "Twin Sport", 29, 36, ("oil", "coolant", "boost", "fuel")),
    ("twin_sport_plus", "Twin Sport Plus", 37, 40, ("oil", "coolant", "boost", "fuel")),
)

READOUTS = {
    "range": ("RANGE", "{{range}} {{u:dist}}"),
    "fuel": ("FUEL", "{{fuelPct}}%"),
    "oil": ("OIL TEMP", "{{oil}} {{u:temp}}"),
    "coolant": ("COOLANT", "{{coolant}} {{u:temp}}"),
    "boost": ("BOOST", "{{boost}} {{u:boost}}"),
}


def widget(name, kind, x, y, width, height, **options):
    return dict(id=name, type=kind, x=x, y=y, w=width, h=height, **options)


def text(name, x, y, width, height, value, font, color="fg", **options):
    return widget(name, "text", x, y, width, height, z=5, text=value,
                  font=font, color=color, align="center", **options)


def make_layout(key, name, band, segments, readouts):
    # Mirror one segmented arc around twelve o'clock. Each end fills toward
    # the upper shoulder. Keep the bottom strip and its telltale area clear.
    widgets = [
        widget("background", "fill", 0, 0, 1920, 636, z=0, color="bg"),
        widget("tachometers", "revarc", 560, 160, 800, 473, z=2, center=[400, 250],
               r=382, band=band, start=237, sweep=246, split=60, segments=segments),
        text("drive_mode", 735, 142, 450, 30, "{{mode}}", "head", "accent", spacing=3),
        text("speed", 710, 195, 500, 192, "{{speed}}", "n_speed"),
        text("speed_unit", 865, 397, 190, 36, "{{u:speed}}", "n_unit", "dim"),
        text("gear", 818, 451, 284, 83, "{{gear}}", "n_gear"),
        text("rpm", 770, 558, 380, 36, "{{rpm}} RPM", "head", "accent"),
    ]
    if key == "twin_sport_plus":
        widgets.insert(2, widget("shift_lights", "shiftbar", 765, 104, 390, 15,
                                 z=2, segments=24))

    positions = [(248, 251), (1388, 251), (248, 444), (1388, 444)]
    for sensor, (x, y) in zip(readouts, positions):
        label, value = READOUTS[sensor]
        widgets.extend([
            text(sensor + "_label", x, y, 284, 30, label, "head", "accent", spacing=1),
            text(sensor + "_value", x, y + 39, 284, 60, value, "b_val"),
        ])
    return dict(schemaVersion=2, name=name, theme=key, packWaste=3, widgets=widgets)


if __name__ == "__main__":
    directory = Path(__file__).resolve().parent.parent / "apps/g20_sport_plus/hud/layouts"
    for spec in LAYOUTS:
        layout = make_layout(*spec)
        (directory / (spec[0] + ".json")).write_text(json.dumps(layout, indent=2) + "\n")
