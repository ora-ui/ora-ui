"""Builds the Ora landing scene in Blender from scene/specimen.json (the real components, measured).

1 Blender unit = 1 CSS px = 1 mm. Run headless:
  blender -b -P scene/build.py -- --out scene/renders/look.png --samples 128 [--save scene/ora.blend]
"""

import json
import math
import subprocess
import sys
from pathlib import Path

import bmesh
import bpy
from mathutils import Matrix, Vector

HERE = Path(__file__).resolve().parent
ARGS = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []


def arg(name, default=None):
    return ARGS[ARGS.index(name) + 1] if name in ARGS else default


DARK = arg("--theme", "light") == "dark"  # the page's theme: its specimen, page colour and floor palette
SPEC = {c["name"]: c for c in json.loads((HERE / f"specimen{'-dark' if DARK else ''}.json").read_text(encoding="utf-8"))["components"]}
PAGE = [10, 10, 10] if DARK else [255, 255, 255]  # --background, what alpha colours composite over
FONTS = {w: HERE / f"fonts/geist-{w}.ttf" for w in (400, 500, 600)}  # overlaps merged, so glyphs fill cleanly

# Thickness of each kind of layer, in mm. Thin, like the references.
BODY = 0.7  # switch track, button body
THUMB = 0.75  # switch thumb disc
RIM = 0.6  # border rim of inputs and the outline button
WELL = 0.18  # how far the fill of an input sits below its rim
INK = 0.02  # printed text depth

# The bento grid, in CSS-like mm (x right, y down): (x, y, w, h, what fills the cell, level in mm).
# A cell holds a component (centred), the logo, a fill (hatch, accent, accent-soft, gradient) or nothing.
LAYOUTS = {
    "v2": [
        (0, 0, 280, 70, "input-filled", 0),
        (280, 0, 90, 70, "switch-on", 0),
        (370, 0, 90, 70, "switch-off", 0),
        (460, 0, 280, 70, "button-outline", 0),
        (0, 70, 140, 120, "switch-on", 0),
        (140, 70, 140, 120, "button-solid", 0),
        (280, 70, 180, 120, "logo", 0),
        (460, 70, 140, 120, "button-soft", 0),
        (600, 70, 140, 120, "switch-off", 0),
        (0, 190, 280, 70, "input-search", 0),
        (280, 190, 180, 70, "button-surface", 0),
        (460, 190, 280, 70, "input-empty", 0),
    ],
    # Columns 0 200 340 520 640 820 960 1160, rows 0 110 230 350 470 580 700.
    "v3": [
        (0, 0, 200, 110, "hatch", 0),
        (200, 0, 320, 110, "input-search", 0),
        (520, 0, 120, 110, "kbd", 0),
        (640, 0, 180, 230, "gradient", -4),
        (820, 0, 340, 110, "button-outline", 0),
        (0, 110, 200, 240, "checkbox-group", 0),
        (200, 110, 140, 120, "accent", -4),
        (340, 110, 180, 120, "button-solid", 0),
        (520, 110, 120, 120, "", 3),
        (820, 110, 140, 120, "button-soft", 0),
        (960, 110, 200, 240, "toggle-group", 0),
        (200, 230, 140, 240, "hatch", 0),
        (340, 230, 480, 240, "logo", 0),
        (820, 230, 140, 120, "", 3),
        (0, 350, 200, 120, "switch-dark", 0),
        (820, 350, 140, 120, "", 0),
        (960, 350, 200, 120, "", -4),
        (0, 470, 340, 110, "input-empty", 0),
        (340, 470, 180, 110, "button-surface", 0),
        (520, 470, 120, 110, "accent-soft", -4),
        (520, 580, 120, 120, "", 0),
        (640, 470, 180, 110, "hatch", 3),
        (820, 470, 340, 110, "", 0),
        (0, 580, 200, 120, "", -4),
        (200, 580, 320, 120, "", 0),
        (640, 580, 520, 120, "", 0),
    ],
    # All one level. Columns 0 220 380 620 860 1020 1240, rows 0 130 260 380 500 630 760.
    # Hatch in the accent never touches grey hatch; toys fill a few gaps.
    "v4": [
        (0, 0, 220, 130, "", 0),
        (220, 0, 400, 130, "input-search", 0),
        (620, 0, 240, 130, "hatch-accent", 0),
        (860, 0, 160, 130, "kbd", 0),
        (1020, 0, 220, 130, "hatch", 0),
        (0, 130, 220, 250, "checkbox-group", 0),
        (220, 130, 160, 130, "", 0),
        (380, 130, 240, 130, "button-solid", 0),
        (620, 130, 240, 130, "", 0),
        (860, 130, 160, 130, "button-soft", 0),
        (1020, 130, 220, 130, "toggle-group", 0),
        (1020, 260, 220, 120, "", 0),
        (220, 260, 160, 240, "hatch", 0),
        (380, 260, 480, 240, "logo", 0),
        (860, 260, 160, 240, "hatch-accent", 0),
        (0, 380, 220, 120, "switch-dark", 0),
        (1020, 380, 220, 120, "", 0),
        (0, 500, 380, 130, "input-empty", 0),
        (380, 500, 240, 130, "button-surface", 0),
        (620, 500, 240, 130, "hatch", 0),
        (860, 500, 380, 130, "button-outline", 0),
        (0, 630, 220, 130, "hatch-accent", 0),
        (220, 630, 400, 130, "", 0),
        (620, 630, 240, 130, "", 0),
        (860, 630, 380, 130, "", 0),
    ],
}
# Toys, one to a cell, kept small and mostly towards the edges of the view; some sit in the
# lattice outside the cells. (kind, centre x, centre y, turn in degrees), CSS-like mm.
TOYS = {
    "v4": [
        ("ball:blue", 110, 60, 0),
        ("lego-2x4:white", 740, -42, 18),
        ("ball:white", 300, 700, 0),
        ("lego-2x4:blue", 1080, 690, -14),
    ],
}
LAYOUT = arg("--layout", "v4")
CELLS = LAYOUTS[LAYOUT]
FILLS = {"accent": [0, 144, 255, 1], "accent-soft": SPEC["swatch-accent-soft"]["layers"][0]["bg"]}  # accent-9, accent-3
GRID_W = max(c[0] + c[2] for c in CELLS)
GRID_H = max(c[1] + c[3] for c in CELLS)
# Interactive states, rendered as sprites over the plate (see scene/sprites.sh).
SWITCH_T = float(arg("--switch-t", 0))  # the dark-mode switch: 0 off (at rest, the page is light), 1 on
BUTTON = arg("--button", "rest")  # the sprite button: rest, hover (lifted a touch) or pressed
CHECKS = int(arg("--checks", 3))  # the checkboxes ticked, a bit per row from the top: 3 is the first two
BUTTON_POSE = {"hover": (0.5, 1.0), "pressed": (0.0, 0.97)}  # (lift in mm, scale)
SWITCH_ON_RGB = [0, 144, 255, 1]  # on in the accent, like a switch on the page with the accent theme
LIT = "--lit" in ARGS  # the sprite piece's cell has its guides in the accent: its hover and focus
LIT_BOX = None  # that cell, (x, y, w, h), set in main
SWATCH = {k[7:]: c["layers"][0]["bg"] for k, c in SPEC.items() if k.startswith("swatch-")}
# Ora's button states per variant, as {state: (bg, border colour)}: None keeps the rest colour.
BUTTON_STATES = {
    "button-solid": {"hover": (SWATCH["theme-10"], None), "pressed": (SWATCH["theme-10"], None)},
    "button-soft": {"hover": (SWATCH["theme-a4"], None), "pressed": (SWATCH["theme-a5"], None)},
    "button-outline": {"hover": (SWATCH["theme-a2"], None), "pressed": (SWATCH["theme-a3"], None)},
    "button-surface": {"hover": (None, SWATCH["theme-a8"]), "pressed": (SWATCH["theme-a3"], SWATCH["theme-a8"])},
}
SPRITE = arg("--sprite")  # render only this piece's region, and write its placement to --meta
LIFT = float(arg("--lift", 0.02))  # pieces rest on the ground (a hair up, so faces don't coincide)

# Grid lines: dashed like the site's border-dashed guides, with a small square where lines meet.
DASH, GAP, LINE_W = 3.0, 3.0, 0.8
EXTEND = float(arg("--extend", 1600))  # the grid carries on past its cells, out of frame
OUTER = 160  # pitch of the plain lattice outside the cells
LINE_RGB = [58, 61, 67, 1] if DARK else [176, 180, 187, 1]
HATCH_RGB = [40, 42, 47, 1] if DARK else [200, 204, 211, 1]  # the site uses neutral-a2: faint, a shade under the guides
HATCH_ACCENT_RGB = SPEC["swatch-accent-4" if DARK else "swatch-accent-7"]["layers"][0]["bg"]  # the diagonal hatch: accent-7 light, accent-4 dark
LIT_RGB = [0, 144, 255, 1]  # accent-9: a lit cell's guides
TOY = {
    "blue": [0, 144, 255, 1], "orange": [255, 122, 61, 1], "yellow": [255, 200, 70, 1], "ink": [32, 32, 32, 1],
    "white": [234, 230, 221, 1], "red": [232, 64, 52, 1], "green": [52, 168, 100, 1], "purple": [140, 92, 230, 1],
}
LOGO_MARK = (
    "M15.053 0c2.365 0 3.548 0 4.283.732.735.732.735 1.911.735 4.268v10c0 2.357 0 3.535-.735 4.268C18.6 20 17.418 20 15.053 20H5.018c-2.366 0-3.548 0-4.283-.732C0 18.535 0 17.357 0 15V5C0 2.643 0 1.465.735.732 1.47 0 2.652 0 5.018 0h10.035Zm-.026 5c-.306.257-.679.35-1.073.347a17.753 17.753 0 0 0-.406-.005 69.604 69.604 0 0 0-.372-.004h-.153a2.928 2.928 0 0 0-.92.112c-.407.124-.815.324-1.107.642l-.05.057c-.39.4-.652.842-.785 1.39l-.022.098c-.062.274-.09.54-.1.82l-.004.094a4.432 4.432 0 0 0-.234-1.358c-.287-.715-.792-1.282-1.492-1.609l-.068-.03c-.493-.236-1.04-.227-1.574-.218l-.379.006-.156.001c-.27.007-.504-.012-.75-.128l-.09-.047-.09-.047a7.492 7.492 0 0 0-.184-.095c.328.503.408.966.408 1.56v.284l.001.184c0 .194.011.378.046.57l.013.065c.078.473.315.927.638 1.278.666.7 1.497 1.011 2.451 1.044l.082.002c-.898.083-1.684.256-2.365.888-.653.657-.872 1.433-.876 2.336l-.002.264-.002.17c-.001.421-.102.761-.295 1.135a8.671 8.671 0 0 0-.1.194c.314-.248.703-.352 1.096-.35l.154.002a67.426 67.426 0 0 0 .726.007h.106c.276.004.512-.012.78-.082l.076-.02c.333-.09.653-.253.928-.46.782-.618 1.028-1.509 1.145-2.459l.007-.058c.037.487.105.992.314 1.438l.024.05c.157.321.369.645.649.871l.053.043c.3.267.644.463 1.028.583l.064.017c.326.092.326.092 1.222.077.49-.009.944-.034 1.396.188.088.048.174.091.268.127-.156-.25-.292-.513-.353-.804l-.011-.058c-.062-.449-.062-.449-.066-.903a116.017 116.017 0 0 0-.006-.432c-.006-.565-.209-1.074-.536-1.53-.523-.672-1.289-1.057-2.12-1.174l-.098-.013-.284-.039-.062-.008.193-.016.08-.007c.155-.012.306-.025.456-.066l.051-.015c.555-.152 1.086-.353 1.488-.785l.046-.05c.272-.26.495-.59.618-.947l.032-.098c.124-.368.148-.714.147-1.1-.003-.603-.023-1.198.316-1.723.055-.08.083-.109.083-.206Z"
)
INK_RGB = [238, 238, 238, 1] if DARK else [32, 32, 32, 1]  # theme-9 (light), gray-12 (dark)

GROUND = (10, 11, 13) if DARK else (226, 229, 235)


# ---------------------------------------------------------------- colour


def lin(c):
    c = c / 255
    return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4


def over_white(rgba):
    """CSS colour with alpha, composited over the page, as linear RGBA."""
    r, g, b, a = rgba
    return tuple(lin(a * v + (1 - a) * u) for v, u in zip((r, g, b), PAGE)) + (1.0,)


_mats = {}


def material(rgba, rough=0.42, coat=0.15, kind="clay"):
    key = (tuple(rgba), rough, coat, kind)
    if key in _mats:
        return _mats[key]
    m = bpy.data.materials.new(f"{kind}-{'-'.join(map(str, rgba))}")
    m.use_nodes = True
    p = m.node_tree.nodes["Principled BSDF"]
    p.inputs["Base Color"].default_value = over_white(rgba)
    p.inputs["Roughness"].default_value = rough
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Coat Roughness"].default_value = 0.25
    if kind == "gobo":
        p.inputs["Roughness"].default_value = 1
        p.inputs["Coat Weight"].default_value = 0
    if kind == "ink":
        p.inputs["Roughness"].default_value = 0.6
        p.inputs["Coat Weight"].default_value = 0
    _mats[key] = m
    return m


# ---------------------------------------------------------------- geometry


def link(o):
    bpy.context.view_layer.active_layer_collection.collection.objects.link(o)


def svg_mesh(name, d, view_box, width):
    """Import one SVG path (evenodd) as a flat mesh, `width` wide, origin at its centre."""
    svg = Path(bpy.app.tempdir or "/tmp") / f"{name}.svg"
    svg.write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{view_box}"><path fill-rule="evenodd" d="{d}"/></svg>')
    if "io_curve_svg" not in bpy.context.preferences.addons:
        bpy.ops.preferences.addon_enable(module="io_curve_svg")
    before = set(bpy.data.objects)
    bpy.ops.import_curve.svg(filepath=str(svg))
    o = next(o for o in bpy.data.objects if o not in before)
    o.name = name
    for c in list(o.users_collection):
        c.objects.unlink(o)
    link(o)
    bpy.context.view_layer.update()
    k = width / o.dimensions.x
    o.scale = (k, k, 1)
    bpy.context.view_layer.objects.active = o
    for other in bpy.context.view_layer.objects:
        other.select_set(other == o)
    bpy.ops.object.convert(target="MESH")
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
    return o


def raise_flat(me, height):
    """Turn a flat mesh into a prism, straight up. The solidify modifier follows vertex normals, and the slivers
    a filled curve has along its straight edges point theirs anywhere, which notches the prism's side."""
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-4)
    top = bmesh.ops.extrude_face_region(bm, geom=bm.faces[:], use_keep_orig=True)["geom"]
    bmesh.ops.translate(bm, verts=[v for v in top if isinstance(v, bmesh.types.BMVert)], vec=(0, 0, height))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()


def rounded_rect(w, h, r, cx=0.0, cy=0.0, seg=24):
    """Counter-clockwise outline of a rounded rectangle centred on (cx, cy)."""
    r = max(0.01, min(r, w / 2, h / 2))
    pts = []
    corners = [(w / 2 - r, -h / 2 + r, -90), (w / 2 - r, h / 2 - r, 0), (-w / 2 + r, h / 2 - r, 90), (-w / 2 + r, -h / 2 + r, 180)]
    for x, y, a0 in corners:
        for i in range(seg + 1):
            a = math.radians(a0 + 90 * i / seg)
            p = (cx + x + r * math.cos(a), cy + y + r * math.sin(a))
            if not pts or math.dist(p, pts[-1]) > 1e-4:
                pts.append(p)  # a fully round side has no straight edge: skip the repeated point
    if math.dist(pts[0], pts[-1]) <= 1e-4:
        pts.pop()
    return pts


def solid(name, outer, inner=None, z0=0.0, z1=1.0):
    """A prism from z0 to z1: a slab from one outline, or a ring between two outlines of equal length."""
    bm = bmesh.new()
    ob = [bm.verts.new((x, y, z0)) for x, y in outer]
    ot = [bm.verts.new((x, y, z1)) for x, y in outer]
    n = len(outer)
    assert inner is None or len(inner) == n, "ring outlines must match"
    for i in range(n):
        j = (i + 1) % n
        bm.faces.new((ob[i], ob[j], ot[j], ot[i]))
    if inner is None:
        bm.faces.new(ot)
        bm.faces.new(list(reversed(ob)))
    else:
        ib = [bm.verts.new((x, y, z0)) for x, y in inner]
        it = [bm.verts.new((x, y, z1)) for x, y in inner]
        for i in range(n):
            j = (i + 1) % n
            bm.faces.new((ot[i], ot[j], it[j], it[i]))
            bm.faces.new((ob[j], ob[i], ib[i], ib[j]))
            bm.faces.new((ib[j], ib[i], it[i], it[j]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    me.shade_smooth()
    me.set_sharp_from_angle(angle=math.radians(40))
    ob_ = bpy.data.objects.new(name, me)
    link(ob_)
    return ob_


def bevel(obj, width):
    m = obj.modifiers.new("bevel", "BEVEL")
    m.width = width
    m.segments = 5
    m.limit_method = "ANGLE"
    m.angle_limit = math.radians(40)
    m.harden_normals = False
    m.profile = 0.6
    return obj


def slab(name, w, h, r, cx, cy, z0, thick, mat, edge=0.3):
    o = solid(name, rounded_rect(w, h, r, cx, cy), z0=z0, z1=z0 + thick)
    o.data.materials.append(mat)
    return bevel(o, min(edge, thick * 0.45))


def ring(name, w, h, r, band, cx, cy, z0, thick, mat, edge=0.25):
    outer = rounded_rect(w, h, r, cx, cy)
    inner = rounded_rect(w - 2 * band, h - 2 * band, max(r - band, 0.01), cx, cy)
    o = solid(name, outer, inner, z0=z0, z1=z0 + thick)
    o.data.materials.append(mat)
    return bevel(o, min(edge, band * 0.45, thick * 0.45))


# ---------------------------------------------------------------- text

_text_scale = {}


def text_obj(name, t, x, y, z, size, weight, rgba):
    cu = bpy.data.curves.new(name, "FONT")
    cu.body = t
    cu.font = bpy.data.fonts.load(str(FONTS[weight]), check_existing=True)
    cu.size = size
    cu.align_x = "LEFT"
    cu.align_y = "CENTER"
    cu.extrude = INK / 2
    o = bpy.data.objects.new(name, cu)
    link(o)
    o.data.materials.append(material(rgba, kind="ink"))
    o.location = (x, y, z + INK / 2 + 0.01)
    return o


def calibrate(spec_texts):
    """Blender's font size is not CSS's: scale so a measured run matches its CSS width."""
    for t in spec_texts:
        if t.get("w") and (t["size"], t["weight"]) not in _text_scale:
            o = text_obj("calib", t["text"], 0, 0, -50, t["size"], t["weight"], t["color"])
            bpy.context.view_layer.update()
            _text_scale[(t["size"], t["weight"])] = t["w"] / o.dimensions.x
            bpy.data.objects.remove(o)


def text_size(size, weight):
    k = _text_scale.get((size, weight)) or next(iter(_text_scale.values()), 1.0)
    return size * k


# ---------------------------------------------------------------- components


def over(rgba, under):
    """CSS colour with alpha over an opaque sRGB colour, as opaque sRGB."""
    r, g, b, al = rgba
    return [al * v + (1 - al) * u for v, u in zip((r, g, b), under)] + [1]


def lerp(a, b, t):
    return [x + (y - x) * t for x, y in zip(a, b)]


def posed_spec(name):
    """The measured spec, changed to the state this render asks for."""
    spec = json.loads(json.dumps(SPEC[name]))
    if name == "switch-dark":
        # Measured checked; off is Ora's unchecked switch (neutral-a6 track, thumb at the left).
        track, thumb = spec["layers"]
        t = SWITCH_T
        off = SPEC["switch-off"]["layers"]
        track["bg"] = lerp(over(off[0]["bg"], PAGE), SWITCH_ON_RGB, t)
        thumb["x"] = track["x"] + 1 + 14 * t
        thumb["bg"] = lerp(off[1]["bg"], [255, 255, 255, 1], t)
    if name == SPRITE and name in BUTTON_STATES and BUTTON != "rest":
        bg, border = BUTTON_STATES[name][BUTTON]
        body = spec["layers"][0]
        body["bg"] = bg or body["bg"]
        if border:
            body["border"]["color"] = border
    if name == "checkbox-group":
        # Measured with the first two ticked: each row takes the ticked or the empty box's look.
        ticked, empty = spec["layers"][0], spec["layers"][2]
        check = spec["icons"][0]
        rows, icons = [], []
        for i, L in enumerate(spec["layers"]):
            on = CHECKS >> i & 1
            rows.append({**(ticked if on else empty), "y": L["y"]})
            if on:
                icons.append({**check, "y": check["y"] - ticked["y"] + L["y"]})
        spec["layers"], spec["icons"] = rows, icons
    return spec


def pose(name, left, top, lift, scale):
    """Lift and scale a built piece about its centre: the button's hover and press."""
    spec = SPEC[name]
    centre = Vector((left + spec["w"] / 2, -(top + spec["h"] / 2), 0))
    e = bpy.data.objects.new(f"{name}.pose", None)
    bpy.context.scene.collection.objects.link(e)
    e.location = centre
    for o in bpy.data.collections[name].objects:
        o.parent = e
        o.matrix_parent_inverse = Matrix.Translation(-centre)
    e.location.z += lift
    e.scale = (scale, scale, scale)


def region(name, left, top, cell):
    """Where a piece lands in the frame, in pixels from the top left: the box every state of it is
    rendered into, and its footprint for hit testing. Measured at rest, so all states share it."""
    from bpy_extras.object_utils import world_to_camera_view

    sc = bpy.context.scene
    bpy.context.view_layer.update()
    W, H = sc.render.resolution_x, sc.render.resolution_y

    def px(co):
        v = world_to_camera_view(sc, sc.camera, co)
        return v.x * W, (1 - v.y) * H

    pts = [px(o.matrix_world @ Vector(c)) for o in bpy.data.collections[name].objects for c in o.bound_box]
    cx, cy, cw, ch = cell  # the cell's guides and corner squares light up, so the sprite covers them
    pts += [px(Vector((x, -y, 0))) for x in (cx - 4, cx + cw + 4) for y in (cy - 4, cy + ch + 4)]
    k = W / 1920
    pad = math.ceil(10 * k)  # room for a hover shadow
    feather = math.ceil(8 * k)  # faded out on the page, so render seams never show
    x0 = max(0, math.floor(min(p[0] for p in pts)) - pad - feather)
    y0 = max(0, math.floor(min(p[1] for p in pts)) - pad - feather)
    x1 = min(W, math.ceil(max(p[0] for p in pts)) + pad + feather)
    y1 = min(H, math.ceil(max(p[1] for p in pts)) + pad + feather)
    spec = SPEC[name]
    foot = [(left, top), (left + spec["w"], top), (left + spec["w"], top + spec["h"]), (left, top + spec["h"])]
    hit = [[round(c, 1) for c in px(Vector((x, -y, 0)))] for x, y in foot]
    # The focus ring: the piece's first layer (button body, switch track), outset like Ora's outline.
    L = spec["layers"][0]
    gap = 2.0 if name.startswith("button") else 1.0
    outline = rounded_rect(L["w"] + 2 * gap, L["h"] + 2 * gap, L["radius"] + gap, left + L["x"] + L["w"] / 2, -(top + L["y"] + L["h"] / 2), seg=8)
    ring_ = [[round(c, 1) for c in px(Vector((x, y, BODY)))] for x, y in outline]
    meta = {"frame": [W, H], "rect": [x0, y0, x1 - x0, y1 - y0], "feather": feather, "hit": hit, "ring": ring_}
    if name == "checkbox-group":
        # One footprint per row, box and label, so each row toggles on its own.
        meta["rows"] = []
        for L, T in zip(spec["layers"], spec["texts"]):
            x0_, y0_, x1_, y1_ = left + L["x"], top + L["y"] - 4, left + T["x"] + T["w"], top + L["y"] + L["h"] + 4
            meta["rows"].append([[round(c, 1) for c in px(Vector((x, -y, 0)))] for x, y in ((x0_, y0_), (x1_, y0_), (x1_, y1_), (x0_, y1_))])
    return meta


def build(name, left, top, floor, lift):
    """One component, top-left at (left, top), on a cell whose surface is at z = floor.

    Layers stack: a layer sits on the last earlier layer whose box contains it, and takes its colour
    over that layer's, as on the page. Text and icons sit on the topmost layer under them, or are
    printed straight on the cell.
    """
    spec = posed_spec(name)
    coll = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(coll)
    layer_coll = bpy.context.view_layer.layer_collection.children[coll.name]
    bpy.context.view_layer.active_layer_collection = layer_coll

    # CSS (x right, y down) → Blender (x right, y up). (ox, oy) is the component's top-left.
    ox, oy = left, -top

    def at(x, y):
        return ox + x, oy - y

    def inside(L, x0, y0, x1, y1, tol=0.5):
        return L["x"] - tol <= x0 and L["y"] - tol <= y0 and x1 <= L["x"] + L["w"] + tol and y1 <= L["y"] + L["h"] + tol

    placed = []  # (layer, top z, opaque colour)
    for L in spec["layers"]:
        parent = next((q for q in reversed(placed) if inside(q[0], L["x"], L["y"], L["x"] + L["w"], L["y"] + L["h"])), None)
        z = parent[1] if parent else floor + lift
        under = parent[2][:3] if parent else PAGE
        cx, cy = at(L["x"] + L["w"] / 2, L["y"] + L["h"] / 2)
        slot = L["slot"]
        bg = over(L["bg"], under) if L["bg"] else None
        if slot == "switch":
            slab(f"{name}.track", L["w"], L["h"], L["radius"], cx, cy, z, BODY, material(bg, rough=0.38))
            top_z = z + BODY
        elif slot == "switch-thumb":
            slab(f"{name}.thumb", L["w"], L["h"], L["radius"], cx, cy, z, THUMB, material(bg, rough=0.3, coat=0.4), edge=0.55)
            top_z = z + THUMB
        elif L["border"] and L["border"]["color"]:
            # A border becomes a raised rim; the fill sits a little lower inside it.
            bg = bg or over(PAGE + [1], under)
            band = L["border"]["width"]
            ring(f"{name}.rim", L["w"], L["h"], L["radius"], band, cx, cy, z, RIM, material(over(L["border"]["color"], bg[:3]), rough=0.45))
            slab(f"{name}.fill", L["w"] - 2 * band + 0.02, L["h"] - 2 * band + 0.02, L["radius"] - band, cx, cy, z, RIM - WELL, material(bg, rough=0.5, coat=0.05), edge=0.05)
            top_z = z + RIM - WELL
        else:
            slab(f"{name}.body", L["w"], L["h"], L["radius"], cx, cy, z, BODY, material(bg, rough=0.36, coat=0.3))
            top_z = z + BODY
        placed.append((L, top_z, bg))

    def surface(x0, y0, x1, y1):
        q = next((q for q in reversed(placed) if inside(q[0], x0, y0, x1, y1)), None)
        return q[1] if q else floor

    for i, t in enumerate(spec["texts"]):
        x, y = at(t["x"], t["cy"])
        z = surface(t["x"], t["cy"] - 1, t["x"] + t.get("w", 1), t["cy"] + 1)
        text_obj(f"{name}.text{i}", t["text"], x, y, z, text_size(t["size"], t["weight"]), t["weight"], t["color"])

    for i, ic in enumerate(spec.get("icons", [])):
        x, y = at(ic["x"] + ic["w"] / 2, ic["y"] + ic["h"] / 2)
        o = svg_mesh(f"{name}.icon{i}", ic["d"], ic["viewBox"], ic["w"])
        sol = o.modifiers.new("solid", "SOLIDIFY")
        sol.thickness = INK
        sol.offset = 1
        o.data.materials.clear()
        o.data.materials.append(material(ic["color"], kind="ink"))
        o.location = (x, y, surface(ic["x"], ic["y"], ic["x"] + ic["w"], ic["y"] + ic["h"]) + 0.01)

    bpy.context.view_layer.active_layer_collection = bpy.context.view_layer.layer_collection


# ---------------------------------------------------------------- grid and logo


def rect_pts(x0, y0, x1, y1):
    """A CSS rectangle as a counter-clockwise Blender outline (y flipped)."""
    return [(x0, -y1), (x1, -y1), (x1, -y0), (x0, -y0)]


def cell_at(px, py):
    for c in CELLS:
        if c[0] < px < c[0] + c[2] and c[1] < py < c[1] + c[3]:
            return c
    return None


def gradient_material():
    """A diagonal wash from accent-9 to accent-3, on the cell's generated coordinates."""
    if "gradient" in _mats:
        return _mats["gradient"]
    m = bpy.data.materials.new("gradient")
    m.use_nodes = True
    nt = m.node_tree
    p = nt.nodes["Principled BSDF"]
    p.inputs["Roughness"].default_value = 0.6
    tc = nt.nodes.new("ShaderNodeTexCoord")
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    mix = nt.nodes.new("ShaderNodeMath")
    mix.operation = "ADD"
    half = nt.nodes.new("ShaderNodeMath")
    half.operation = "MULTIPLY"
    half.inputs[1].default_value = 0.5
    ramp = nt.nodes.new("ShaderNodeValToRGB")
    ramp.color_ramp.interpolation = "EASE"
    ramp.color_ramp.elements[0].color = over_white([0, 144, 255, 1])
    ramp.color_ramp.elements[1].color = over_white(FILLS["accent-soft"])
    ramp.color_ramp.elements[0].position = 0.05
    ramp.color_ramp.elements[1].position = 0.95
    nt.links.new(tc.outputs["Generated"], sep.inputs[0])
    nt.links.new(sep.outputs["X"], mix.inputs[0])
    nt.links.new(sep.outputs["Y"], mix.inputs[1])
    nt.links.new(mix.outputs[0], half.inputs[0])
    nt.links.new(half.outputs[0], ramp.inputs["Fac"])
    nt.links.new(ramp.outputs["Color"], p.inputs["Base Color"])
    _mats["gradient"] = m
    return m


def ground_and_grid():
    """The floor: one block per cell, up to its level, and plain ground around them, ruled with
    the site's dashed guides. A guide sits on the higher of the two cells it divides; fills have none."""
    ground = material(list(GROUND) + [1], rough=0.7, coat=0)
    if DARK:  # a dark floor reads mostly as its sheen: damp it so the page under the scene sits close
        ground.node_tree.nodes["Principled BSDF"].inputs["Specular IOR Level"].default_value = 0.2
    line_mat = material(LINE_RGB, rough=0.8, coat=0, kind="line")

    for i, (x, y, w, h, what, lv) in enumerate(CELLS):
        o = solid(f"cell{i}", rect_pts(x, y, x + w, y + h), z0=-12, z1=lv)
        o.data.materials.append(gradient_material() if what == "gradient" else material(FILLS[what], rough=0.5, coat=0.1) if what in FILLS else ground)
    B = 6000
    for i, r in enumerate([(-B, -B, GRID_W + B, 0), (-B, GRID_H, GRID_W + B, GRID_H + B), (-B, 0, 0, GRID_H), (GRID_W, 0, GRID_W + B, GRID_H)]):
        solid(f"ground{i}", rect_pts(*r), z0=-12, z1=0).data.materials.append(ground)

    bm = bmesh.new()
    period = DASH + GAP

    lit_bm = bmesh.new()

    def quad(pts, z, into=None):
        into = into or bm
        into.faces.new([into.verts.new((px, -py, z)) for px, py in pts])

    def on_lit(fixed, a, b, horizontal):
        if not LIT_BOX:
            return False
        x, y, w, h = LIT_BOX
        if horizontal:
            return fixed in (y, y + h) and x <= a and b <= x + w
        return fixed in (x, x + w) and y <= a and b <= y + h

    def dashes(a, b, fixed, horizontal, z, shift=0.0):
        into = lit_bm if on_lit(fixed, a, b, horizontal) else bm
        c = fixed + shift
        t = math.floor(a / period) * period  # phase is global, so crossing lines line up
        while t < b:
            s0, s1 = max(t, a), min(t + DASH, b)
            if s1 - s0 > 0.2:
                if horizontal:
                    quad([(s0, c - LINE_W / 2), (s1, c - LINE_W / 2), (s1, c + LINE_W / 2), (s0, c + LINE_W / 2)], z, into)
                else:
                    quad([(c - LINE_W / 2, s0), (c + LINE_W / 2, s0), (c + LINE_W / 2, s1), (c - LINE_W / 2, s1)], z, into)
            t += period

    xs = sorted({c[0] for c in CELLS} | {c[0] + c[2] for c in CELLS})
    ys = sorted({c[1] for c in CELLS} | {c[1] + c[3] for c in CELLS})

    # Edges of the cells, split wherever the neighbour across them changes.
    for x, y, w, h, what, lv in CELLS:
        if what in FILLS or what == "gradient":
            continue
        edges = [  # (fixed, a, b, horizontal, outward normal, is top or left)
            (y, x, x + w, True, -1, True),
            (y + h, x, x + w, True, 1, False),
            (x, y, y + h, False, -1, True),
            (x + w, y, y + h, False, 1, False),
        ]
        for fixed, a, b, horiz, n, lead in edges:
            cuts = sorted({a, b} | {v for v in (xs if horiz else ys) if a < v < b})
            for s0, s1 in zip(cuts, cuts[1:]):
                m = (s0 + s1) / 2
                nb = cell_at(m, fixed + n) if horiz else cell_at(fixed + n, m)
                nb_lv = nb[5] if nb else 0
                nb_fill = nb is not None and (nb[4] in FILLS or nb[4] == "gradient")
                if nb is None or nb_fill:
                    draw = lv >= nb_lv
                else:
                    draw = lv > nb_lv or (lv == nb_lv and lead)
                if draw:
                    # Over a drop, keep the line on the cell's own top rather than half over the edge.
                    shift = -n * LINE_W / 2 if (lv > nb_lv) else 0.0
                    dashes(s0, s1, fixed, horiz, lv + 0.04, shift)

    # Outside the cells the guides carry on as a plain lattice, so the whole view is ruled.
    ox = sorted(set(xs) | {-OUTER * k for k in range(1, 12)} | {GRID_W + OUTER * k for k in range(1, 12)})
    oy = sorted(set(ys) | {-OUTER * k for k in range(1, 9)} | {GRID_H + OUTER * k for k in range(1, 9)})
    for v in ox:
        if 0 <= v <= GRID_W:
            dashes(-EXTEND, -0.4, v, False, 0.04)
            dashes(GRID_H + 0.4, GRID_H + EXTEND, v, False, 0.04)
        else:
            dashes(-EXTEND, GRID_H + EXTEND, v, False, 0.04)
    for v in oy:
        if 0 <= v <= GRID_H:
            dashes(-EXTEND, -0.4, v, True, 0.04)
            dashes(GRID_W + 0.4, GRID_W + EXTEND, v, True, 0.04)
        else:
            dashes(-EXTEND, GRID_W + EXTEND, v, True, 0.04)

    lit_mat = material(LIT_RGB, rough=0.8, coat=0, kind="line")
    for nm, b_, mat in (("grid", bm, line_mat), ("grid.lit", lit_bm, lit_mat)):
        me = bpy.data.meshes.new(nm)
        b_.to_mesh(me)
        b_.free()
        for f in me.polygons:
            if f.normal.z < 0:
                f.flip()
        o = bpy.data.objects.new(nm, me)
        link(o)
        o.data.materials.append(mat)

    # The site's diagonal hatch (repeating -45deg, 1px every 6px), ruled inside hatch cells.
    for kind, rgba in (("hatch", HATCH_RGB), ("hatch-accent", HATCH_ACCENT_RGB)):
        bm = bmesh.new()
        pad, k = 5.0, math.sqrt(2)
        for x, y, w, h, what, lv in CELLS:
            if what != kind:
                continue
            x0, y0, x1, y1 = x + pad, y + pad, x + w - pad, y + h - pad
            c = x0 + y0 + 6 * k
            while c < x1 + y1:
                # the segment of x + y = c inside the box, thickened 1mm across
                p0 = (max(x0, c - y1), min(y1, c - x0))
                p1 = (min(x1, c - y0), max(y0, c - x1))
                if math.dist(p0, p1) > 0.5:
                    o_ = (0.5 / k, 0.5 / k)
                    quad([(p0[0] - o_[0], p0[1] - o_[1]), (p1[0] - o_[0], p1[1] - o_[1]), (p1[0] + o_[0], p1[1] + o_[1]), (p0[0] + o_[0], p0[1] + o_[1])], lv + 0.03)
                c += 6 * k
        me = bpy.data.meshes.new(kind)
        bm.to_mesh(me)
        bm.free()
        for f in me.polygons:
            if f.normal.z < 0:
                f.flip()
        o = bpy.data.objects.new(kind, me)
        link(o)
        o.data.materials.append(material(rgba, rough=0.8, coat=0, kind="line"))

    # A small square where guides meet, on corners where every cell around is at one level.
    mark_mat = ground
    for i, (cx, cy) in enumerate(sorted({(c[0] + dx, c[1] + dy) for c in CELLS for dx in (0, c[2]) for dy in (0, c[3])})):
        around = [cell_at(cx + sx, cy + sy) for sx in (-1, 1) for sy in (-1, 1)]
        if any(c is not None and (c[4] in FILLS or c[4] == "gradient") for c in around):
            continue
        levels = {c[5] if c else 0 for c in around}
        if len(levels) > 1:
            continue
        z = levels.pop()
        slab(f"mark{i}", 7, 7, 0.6, cx, -cy, z, 0.08, mark_mat, edge=0.01)
        lit = LIT_BOX and (on_lit(cy, cx, cx, True) or on_lit(cx, cy, cy, False))
        ring(f"mark{i}.edge", 7, 7, 0.6, 0.8, cx, -cy, z, 0.1, lit_mat if lit else line_mat, edge=0.01)


def logo(cx, cy, z, width):
    """The Ora mark (from header/assets/logo.tsx) and the wordmark in Geist 500, `width` wide, centred on (cx, cy)."""
    word = text_obj("wordmark", "Ora UI", 0, 0, z, 10, 500, INK_RGB)
    word.data.space_character = float(arg("--tracking", 0.94))  # display size: tighter than text spacing
    bpy.context.view_layer.update()
    per = word.dimensions.x / 10  # wordmark width per unit of size
    mark_size = width / (1 + 0.35 + per)  # mark, gap, word
    gap = mark_size * 0.35
    word.data.size = mark_size

    mark = svg_mesh("mark", LOGO_MARK, "0 0 20.071 20", mark_size)
    raise_flat(mark.data, BODY * max(1, mark_size / 40))
    mark.data.materials.clear()
    mark.data.materials.append(material(INK_RGB, rough=0.36, coat=0.3))

    word.data.extrude = 0.4 * max(1, mark_size / 40)
    word.location.z = z + word.data.extrude
    bpy.context.view_layer.update()
    left = cx - width / 2
    mark.location = (left + mark_size / 2, cy, z)
    word.location.x = left + mark_size + gap
    # Optically centre the wordmark's cap height on the mark, not the font's line box.
    bb = [word.matrix_world @ Vector(c) for c in word.bound_box]
    word.location.y += cy - (min(v.y for v in bb) + max(v.y for v in bb)) / 2


def toy(kind, cx, cy, z, turn=0.0):
    """Small glossy playthings, about the size of a marble, that fill a few gaps.

    Lego bricks use real Lego sizes in mm (8 mm stud pitch, 9.6 mm brick, 4.8 mm studs), which
    happen to sit right next to components at 1 mm = 1 px.
    """
    plastic = lambda c: material(TOY[c], rough=0.28, coat=0.5)
    turn = math.radians(turn)

    def ball(name, r, x, y, zz, colour):
        bm = bmesh.new()
        bmesh.ops.create_uvsphere(bm, u_segments=64, v_segments=32, radius=r)
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        me.shade_smooth()
        o = bpy.data.objects.new(name, me)
        link(o)
        o.location = (x, y, zz + r)
        o.data.materials.append(plastic(colour))
        return o

    def disc(name, r, t, x, y, zz, colour, edge):
        bm = bmesh.new()
        bmesh.ops.create_cone(bm, cap_ends=True, segments=96, radius1=r, radius2=r, depth=t)
        me = bpy.data.meshes.new(name)
        bm.to_mesh(me)
        bm.free()
        me.shade_smooth()
        me.set_sharp_from_angle(angle=math.radians(40))
        o = bpy.data.objects.new(name, me)
        link(o)
        o.location = (x, y, zz + t / 2)
        o.data.materials.append(plastic(colour))
        return bevel(o, edge)

    name = kind.split(":")[0]
    colour = kind.split(":")[1] if ":" in kind else None
    if name == "ball":
        ball("toy.ball", 11, cx, cy, z, colour or "blue")
    elif name == "marble":
        ball("toy.marble", 9, cx, cy, z, "ink")
    elif name == "puck":
        disc("toy.puck", 12, 6, cx, cy, z, "yellow", 1.6)
    elif name == "prism":
        a, h, L = 22, 19, 34
        o = solid("toy.prism", [(-a / 2, 0), (a / 2, 0), (0, h)], z0=-L / 2, z1=L / 2)
        o.data.materials.append(plastic("orange"))
        bevel(o, 1.4)
        o.rotation_euler = (math.radians(90), 0, turn)
        o.location = (cx, cy, z)
    elif name == "tower":
        # A ring stacker: discs narrowing upwards, rainbow order, with a ball on top.
        zz = z
        for i, (r, c) in enumerate([(13, "red"), (11.5, "orange"), (10, "yellow"), (8.5, "green"), (7, "blue")]):
            disc(f"toy.ring{i}", r, 4.6, cx, cy, zz, c, 1.9)
            zz += 4.6
        ball("toy.cap", 4.5, cx, cy, zz, "purple")
    elif name.startswith("lego"):
        nx, ny = (int(v) for v in name.split("-")[1].split("x"))
        pitch, H = 8.0, 9.6
        mat = plastic(colour)
        parts = [slab("toy.brick", nx * pitch - 0.2, ny * pitch - 0.2, 0.4, 0, 0, 0, H, mat, edge=0.35)]
        for i in range(nx):
            for j in range(ny):
                st = disc(f"toy.stud{i}{j}", 2.4, 1.7, (i - (nx - 1) / 2) * pitch, (j - (ny - 1) / 2) * pitch, H, colour, 0.3)
                parts.append(st)
        root = bpy.data.objects.new("toy.lego", None)
        link(root)
        for o in parts:
            o.parent = root
        root.location = (cx, cy, z)
        root.rotation_euler = (0, 0, turn)


# ---------------------------------------------------------------- light


def sun(target):
    """A softly warm sun from the upper left, low enough to rake across the thin pieces. Returns the direction to it."""
    el = math.radians(float(arg("--sun-elev", 36)))
    az = math.radians(float(arg("--sun-azim", 128)))  # measured from +x, counter-clockwise: 128 is back-left
    d = Vector((math.cos(el) * math.cos(az), math.cos(el) * math.sin(az), math.sin(el)))
    s = bpy.data.lights.new("sun", "SUN")
    s.energy = float(arg("--sun", 1.6 if DARK else 2.0))
    s.angle = math.radians(float(arg("--sun-angle", 1.8)))
    s.color = (0.84, 0.9, 1.0) if DARK else (1.0, 0.82, 0.63)  # moonlight in the dark theme
    o = bpy.data.objects.new("sun", s)
    bpy.context.scene.collection.objects.link(o)
    o.rotation_euler = (-d).to_track_quat("-Z", "Y").to_euler()
    return d


def gobo(target, d):
    """Shadow casters the camera never sees: a window bar and a sprig of leaves, hung above the scene.

    Each shape is drawn in floor coordinates, around where its shadow should land, then lifted along
    the sun's direction so the shadow falls exactly there.
    """
    kind = arg("--gobo", "window+leaves")
    if kind == "none":
        return
    height = float(arg("--gobo-height", 380))
    shift = Vector((d.x, d.y)) * (height / d.z)
    mat = material([60, 60, 60, 1], kind="gobo")
    rot = math.radians(float(arg("--gobo-rot", 24)))
    rng = __import__("random").Random(7)

    def place(o, fx, fy, angle, turn=True):
        # (fx, fy) is a point on the floor, relative to the target; the window turns by rot as a whole.
        p = Vector((fx, fy))
        if turn:
            p.rotate(__import__("mathutils").Matrix.Rotation(rot, 2))
        else:
            angle -= rot
        o.location = (target.x + p.x + shift.x, target.y + p.y + shift.y, height)
        o.rotation_euler = (0, 0, angle + rot)
        for attr in ("visible_camera", "visible_diffuse", "visible_glossy", "visible_transmission"):
            setattr(o, attr, False)
        o.data.materials.append(mat)

    if "window" in kind:
        # One mullion and one transom, the frame of a big window out of shot.
        for i, (fx, fy, w, h) in enumerate([(float(arg("--bar-x", -330)), 40, 26, 2600), (float(arg("--bar-x", -330)), 330, 2600, 22)]):
            place(solid(f"gobo.bar{i}", rounded_rect(w, h, 1), z0=0, z1=2), fx, fy, 0)
    if "leaves" in kind:
        # A sprig reaching in from the top right: leaves along a gentle arc, each a pointed ellipse.
        for i in range(34):
            t = i / 33
            fx = 520 - 330 * t + rng.uniform(-28, 28)
            fy = 300 - 150 * t + 60 * math.sin(t * math.pi) + rng.uniform(-30, 30)
            L = rng.uniform(46, 70)
            pts = [(L / 2 * math.cos(a), 0.36 * L / 2 * math.sin(a) * abs(math.sin(a)) ** -0.35 if math.sin(a) else 0.0) for a in [k / 32 * 2 * math.pi for k in range(32)]]
            place(solid(f"gobo.leaf{i}", pts, z0=0, z1=1), fx, fy, rng.uniform(0, math.pi), turn=False)
        place(solid("gobo.stem", rounded_rect(400, 5, 2), z0=0, z1=1), 380, 260, math.radians(26), turn=False)


# ---------------------------------------------------------------- stage


def stage(target):
    sc = bpy.context.scene
    sc.unit_settings.system = "METRIC"
    sc.unit_settings.scale_length = 0.001  # 1 unit = 1 mm

    w = sc.world or bpy.data.worlds.new("world")
    sc.world = w
    w.use_nodes = True
    bg = w.node_tree.nodes["Background"]
    bg.inputs["Color"].default_value = (0.82, 0.83, 0.85, 1)
    bg.inputs["Strength"].default_value = float(arg("--world", 0.22))

    def area(name, loc, size, power, color=(1, 1, 1)):
        d = bpy.data.lights.new(name, "AREA")
        d.shape = "DISK"
        d.size = size
        d.energy = power * 1e4  # scene is in mm; light falloff is per unit²
        d.color = color
        o = bpy.data.objects.new(name, d)
        sc.collection.objects.link(o)
        o.location = loc
        look = (target - Vector(loc)).to_track_quat("-Z", "Y")
        o.rotation_euler = look.to_euler()
        return o

    if arg("--light", "studio") == "studio":
        # Big soft key from upper left, gentle cool fill from the right, a low warm rim behind.
        area("key", target + Vector((-700, 850, 1500)), float(arg("--keysize", 650)), float(arg("--key", 2500)))
        area("fill", target + Vector((1150, -500, 830)), 2000, float(arg("--fill", 250)), (0.92, 0.95, 1.0))
        area("rim", target + Vector((330, 1500, 370)), 1000, 330, (1.0, 0.96, 0.9))
    else:
        # Late-afternoon window light: a low warm sun through a gobo, over a cool, softer sky.
        bg.inputs["Color"].default_value = (0.52, 0.56, 0.64, 1) if DARK else (0.78, 0.82, 0.9, 1)
        bg.inputs["Strength"].default_value = float(arg("--world", 0.5 if DARK else 0.3))
        area("key", target + Vector((-700, 850, 1500)), 900, float(arg("--key", 600)), (0.86, 0.92, 1.0))
        area("fill", target + Vector((1150, -500, 830)), 2000, float(arg("--fill", 200)), (0.92, 0.95, 1.0))
        sun_dir = sun(target)
        gobo(target, sun_dir)

    cam_d = bpy.data.cameras.new("cam")
    cam_d.lens = float(arg("--lens", 100))
    cam_d.sensor_width = 36
    cam_d.clip_start = 10
    cam_d.clip_end = 20000
    cam = bpy.data.objects.new("cam", cam_d)
    sc.collection.objects.link(cam)
    sc.camera = cam
    elev = math.radians(float(arg("--elev", 45)))
    azim = math.radians(float(arg("--azim", -14)))
    dist = float(arg("--dist", 2250))
    cam.location = target + Vector((dist * math.cos(elev) * math.sin(azim), -dist * math.cos(elev) * math.cos(azim), dist * math.sin(elev)))
    cam.rotation_euler = (target - cam.location).to_track_quat("-Z", "Y").to_euler()

    focus = bpy.data.objects.new("focus", None)
    sc.collection.objects.link(focus)
    focus.location = Vector((float(arg("--fx", target.x)), float(arg("--fy", target.y)), 1))
    cam_d.dof.use_dof = True
    cam_d.dof.focus_object = focus
    cam_d.dof.aperture_fstop = float(arg("--fstop", 4))

    r = sc.render
    r.engine = "CYCLES"
    r.resolution_x, r.resolution_y = int(arg("--w", 1920)), int(arg("--h", 1200))
    r.film_transparent = False
    sc.view_settings.view_transform = "AgX"
    sc.view_settings.look = arg("--look", "AgX - Medium High Contrast")
    sc.view_settings.exposure = float(arg("--exposure", 0.2))
    sc.cycles.samples = int(arg("--samples", 128))
    sc.cycles.use_denoising = True
    sc.cycles.use_adaptive_sampling = True

    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "METAL" if sys.platform == "darwin" else "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = True
    sc.cycles.device = "GPU"


def main():
    for o in list(bpy.data.objects):
        bpy.data.objects.remove(o)
    for c in list(bpy.data.collections):
        bpy.data.collections.remove(c)

    for s in SPEC.values():
        calibrate(s["texts"])

    global LIT_BOX
    placed, cells = {}, {}
    for x, y, w, h, what, lv in CELLS:
        if what == "logo":
            # the logo sits on the ground: floating type doubles up with its shadow
            logo(x + w / 2, -(y + h / 2), lv, w * float(arg("--logo", 0.55 if LAYOUT == "v4" else 0.3)))

        elif what in SPEC:
            spec = SPEC[what]
            placed[what] = (x + (w - spec["w"]) / 2, y + (h - spec["h"]) / 2)
            cells[what] = (x, y, w, h)
            build(what, *placed[what], lv, LIFT)
    for kind, tx, ty, turn in TOYS.get(LAYOUT, []):
        toy(kind, tx, -ty, 0.0, turn)
    if SPRITE and LIT:
        LIT_BOX = cells[SPRITE]
    ground_and_grid()

    target = Vector((GRID_W / 2, -GRID_H / 2, 0))
    stage(target)

    if SPRITE:
        meta = region(SPRITE, *placed[SPRITE], cells[SPRITE])
        r = bpy.context.scene.render
        W, H = meta["frame"]
        x, y, w, h = meta["rect"]
        # Blender floors border * size: a quarter pixel in lands exactly on our pixel edges.
        r.use_border = r.use_crop_to_border = True
        r.border_min_x, r.border_max_x = (x + 0.25) / W, (x + w + 0.25) / W
        r.border_min_y, r.border_max_y = (H - y - h + 0.25) / H, (H - y + 0.25) / H
        if arg("--meta"):
            Path(arg("--meta")).write_text(json.dumps(meta, indent=1))
    if SPRITE in BUTTON_STATES and BUTTON != "rest":
        pose(SPRITE, *placed[SPRITE], *BUTTON_POSE[BUTTON])

    if arg("--save"):
        bpy.ops.wm.save_as_mainfile(filepath=str(Path(arg("--save")).resolve()))
    if arg("--out"):
        out = Path(arg("--out")).resolve()
        img = bpy.context.scene.render.image_settings
        if out.suffix == ".avif":
            # Blender has no AVIF writer: render a 16-bit PNG and encode it 10-bit 4:4:4 with ffmpeg.
            # WebP (8-bit, 4:2:0) blocks and bands the dark theme's flat, softly lit floor.
            png = out.with_suffix(".tmp.png")
            img.file_format, img.color_depth = "PNG", "16"
            bpy.context.scene.render.filepath = str(png)
            bpy.ops.render.render(write_still=True)
            subprocess.run(
                [arg("--ffmpeg", "ffmpeg"), "-hide_banner", "-loglevel", "error", "-y", "-i", str(png),
                 "-c:v", "libaom-av1", "-still-picture", "1", "-crf", arg("--crf", "12"), "-cpu-used", "3",
                 "-pix_fmt", "yuv444p10le", "-colorspace", "bt709", "-color_primaries", "bt709",
                 "-color_trc", "iec61966-2-1", "-color_range", "pc", str(out)],
                check=True,
            )
            png.unlink()
            print(f"Saved: '{out}'")
            return
        if out.suffix == ".webp":
            img.file_format, img.quality = "WEBP", int(arg("--quality", 90))
        bpy.context.scene.render.filepath = str(out)
        bpy.ops.render.render(write_still=True)


main()
