"""Bakes the landing scene for WebGL: meshes, light maps, tone curve and palette for /lab/landing-gl.

  blender -b --factory-startup -P scene/gl.py -- [--samples 256] [--px-per-mm 2.6] [--only mesh|maps|lut]

Every surface is flat on the floor or under a millimetre above it, so light is baked from above, by x and y,
into two maps that hold how much light arrives (1 is all of it), not colour. Both themes share them:
  field    the window bar's and leaves' shadows: soft, so small
  contact  the shadows of the pieces that never move, on the floor: sharp, but white nearly everywhere
Red is the sun, green is the sky and area lights. In the field, red is only the bar's sun: blue is the
leaves', apart so that the shader can sway them. All are stored as square roots.
Buttons and the switch thumb move, so their shadows are left out and the shader draws them.
"""

import json
import math
import subprocess
import sys
import tempfile
import types
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

HERE = Path(__file__).resolve().parent
ELEVATION, AZIMUTH = math.radians(36), math.radians(128)
SUN_DIR = [math.cos(ELEVATION) * math.cos(AZIMUTH), math.cos(ELEVATION) * math.sin(AZIMUTH), math.sin(ELEVATION)]
OUT = HERE.parent / "apps/www/public/landing-gl"
OUT.mkdir(parents=True, exist_ok=True)
USER = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
LOOK = ["--light", "sun", "--dist", "3500", "--exposure", "0.45", "--bar-x", "-560", "--w", "3840", "--h", "2400", "--extend", "500"]


def opt(name, default):
    return USER[USER.index(name) + 1] if name in USER else default


ONLY = opt("--only", "all")
BUTTONS = {"button": "button-solid", "docs": "button-soft", "github": "button-surface", "browse": "button-outline"}


def scene(theme):
    """Run build.py for a theme, with outlines and bevels cut down for real time. Returns its module."""
    src = (HERE / "build.py").read_text(encoding="utf-8")
    body, _, rest = src.rpartition("\nmain()")
    assert body and not rest.strip()
    m = types.ModuleType(f"build_{theme}")
    m.__file__ = str(HERE / "build.py")
    sys.argv = ["blender", "--", *LOOK, "--theme", theme]
    exec(compile(body, m.__file__, "exec"), m.__dict__)
    outline, bevel = m.rounded_rect, m.bevel
    m.rounded_rect = lambda w, h, r, cx=0.0, cy=0.0, seg=24: outline(w, h, r, cx, cy, min(seg, 10))

    def light_bevel(obj, width):
        bevel(obj, width).modifiers["bevel"].segments = 2
        return obj

    m.bevel = light_bevel
    m.main()
    return m


def placement(m):
    placed, cells = {}, {}
    for x, y, w, h, what, _ in m.CELLS:
        if what in m.SPEC and what != "logo":
            s = m.SPEC[what]
            placed[what] = (x + (w - s["w"]) / 2, y + (h - s["h"]) / 2)
            cells[what] = [x, y, w, h]
    return placed, cells


def look_of(o):
    """A material as the shader wants it: linear colour, roughness, coat, specular."""
    p = o.data.materials[0].node_tree.nodes["Principled BSDF"].inputs
    return [*[round(c, 5) for c in p["Base Color"].default_value[:3]], p["Roughness"].default_value,
            p["Coat Weight"].default_value, p["Specular IOR Level"].default_value]


def drawn():
    return [o for o in bpy.context.scene.objects if o.type in ("MESH", "FONT") and not o.name.startswith("gobo")]


def tick_variants(m):
    """The checkboxes with every row ticked and with none, named by state, in place of the built group."""
    left, top = placement(m)[0]["checkbox-group"]
    for o in list(bpy.data.collections["checkbox-group"].objects):
        if ".text" not in o.name:
            bpy.data.objects.remove(o)
    spec = m.SPEC["checkbox-group"]
    for state, bits in (("on", 7), ("off", 0)):
        before = set(bpy.data.objects)
        m.CHECKS = bits
        bpy.data.collections["checkbox-group"].name = "checkbox-group.kept"
        m.build("checkbox-group", left, top, 0, m.LIFT)
        bpy.context.view_layer.update()
        for o in set(bpy.data.objects) - before:
            if ".text" in o.name:
                bpy.data.objects.remove(o)
                continue
            y = sum((o.matrix_world @ Vector(c)).y for c in o.bound_box) / 8
            row = min(range(3), key=lambda i: abs(-(top + spec["layers"][i]["y"] + spec["layers"][i]["h"] / 2) - y))
            kind = o.name.split(".")[1]
            o.name = f"check{row}-{state}.{kind}"
        bpy.data.collections["checkbox-group"].name = f"checkbox-group.{state}"
        bpy.data.collections["checkbox-group.kept"].name = "checkbox-group"
        if state == "on":
            bpy.data.collections["checkbox-group.on"].name = "ticks.on"


def group_of(name):
    """Which mesh of the .glb a part goes in."""
    if is_flat(name):
        return "flat"
    if name.startswith("check") and "-o" in name:
        return name.split(".")[0]
    for piece, spec in BUTTONS.items():
        if name.startswith(spec + "."):
            return piece
    if name == "switch-dark.thumb":
        return "thumb"
    return "still"


def is_flat(name):
    """Guides, hatching and the marks where guides meet: sent as strokes, not meshes, and drawn by the shader."""
    return name in ("hatch", "hatch-accent", "grid") or name.startswith("mark") and name != "mark"


def is_ink(name):
    return ".text" in name or ".icon" in name


# ---------------------------------------------------------------- meshes


def export_mesh(dark_looks):
    parts = {}  # (light look, dark look, kind) -> palette index
    groups = {}
    eye = bpy.context.scene.camera.location.copy()
    for o in drawn():
        name = o.name
        if name.startswith(("cell", "ground")) or is_flat(name):
            continue
        if is_ink(name):  # printed: only the face shows
            if o.type == "FONT":
                o.data.extrude = 0
                o.data.resolution_u = 6
            else:
                o.modifiers.clear()
        elif o.type == "FONT":
            o.data.resolution_u = 8
        kind = "piece"
        if name == "switch-dark.track":
            kind = "track"
        if name == "switch-dark.thumb":
            kind = "thumb"
        role = name.split(".")[1] if group_of(name) in BUTTONS and not is_ink(name) else ""
        key = json.dumps([look_of(o), dark_looks[name], kind, group_of(name) if role else "", role])
        groups.setdefault(group_of(name), []).append((o, parts.setdefault(key, len(parts))))

    depsgraph = bpy.context.evaluated_depsgraph_get()
    depsgraph.update()
    made = []
    for g, members in groups.items():
        objs = []
        for o, part in members:
            me = bpy.data.meshes.new_from_object(o.evaluated_get(depsgraph), depsgraph=depsgraph)
            me.transform(o.matrix_world)
            if is_ink(o.name):
                for v in me.vertices:
                    v.co.z += 0.1  # clear of the face it is printed on, whatever the depth precision
            me.materials.clear()
            for uv in list(me.uv_layers):
                me.uv_layers.remove(uv)
            for a in [a.name for a in me.attributes if a.name not in ("position", "sharp_edge", "sharp_face") and not a.is_internal and not a.is_required]:
                me.attributes.remove(me.attributes[a])
            me.attributes.new("_PART", "FLOAT", "POINT").data.foreach_set("value", [float(part)] * len(me.vertices))
            n = bpy.data.objects.new(f"{g}.{o.name}", me)
            bpy.context.scene.collection.objects.link(n)
            objs.append(n)
        for x in bpy.context.view_layer.objects:
            x.select_set(x in objs)
        bpy.context.view_layer.objects.active = objs[0]
        if len(objs) > 1:
            bpy.ops.object.join()
        j = bpy.context.view_layer.objects.active
        j.name = j.data.name = g
        # The camera never moves: drop what faces away from it.
        import bmesh

        bm = bmesh.new()
        bm.from_mesh(j.data)
        away = [f for f in bm.faces if f.normal.dot((eye - f.calc_center_median()).normalized()) < -0.02]
        bmesh.ops.delete(bm, geom=away, context="FACES")
        bm.to_mesh(j.data)
        bm.free()
        made.append(j)
        print(f"gl: {g}: {len(j.data.vertices)} vertices, {len(j.data.polygons)} faces")

    for x in bpy.context.view_layer.objects:
        x.select_set(x in made)
    bpy.ops.export_scene.gltf(filepath=str(HERE / "renders/raw.glb"), export_format="GLB", use_selection=True, export_yup=False,
                              export_attributes=True, export_materials="NONE", export_animations=False, export_texcoords=False)
    return [json.loads(k) for k in parts]


def strokes(dark_looks):
    """The flat drawing: hatch strokes, guides as unbroken runs (the shader dashes them), and the marks' centres."""
    obj = bpy.data.objects
    n = lambda v: round(v, 2) + 0.0

    def quads(name):
        vs = [v.co for v in obj[name].data.vertices]
        return [vs[i : i + 4] for i in range(0, len(vs), 4)]

    runs = {}
    for q in quads("grid"):
        x0, x1 = min(v.x for v in q), max(v.x for v in q)
        y0, y1 = min(-v.y for v in q), max(-v.y for v in q)
        across = abs((y1 - y0) - 0.8) < 1e-2  # a dash across the page is one line width tall
        key = (across, n((y0 + y1) / 2 if across else (x0 + x1) / 2))
        runs.setdefault(key, []).append((x0, x1) if across else (y0, y1))
    guides = []
    for (across, at), spans in sorted(runs.items()):
        spans.sort()
        a, b = spans[0]
        for s0, s1 in spans[1:] + [(math.inf, math.inf)]:
            if s0 - b > 3.5:
                guides.append([int(across), at, n(a), n(b)])
                a = s0
            b = max(b, s1)
    hatch = {k: [[n(c) for c in (*((q[0] + q[3]) / 2).xy, *((q[1] + q[2]) / 2).xy)] for q in quads(k)] for k in ("hatch", "hatch-accent")}
    marks = [[n(v) for v in (sum((o.matrix_world @ Vector(c) for c in o.bound_box), Vector()) / 8).xy] for o in obj if is_flat(o.name) and o.name.endswith(".edge")]
    looks = {k: [look_of(obj[o]), dark_looks[o]] for k, o in (("guide", "grid"), ("hatch", "hatch"), ("accent", "hatch-accent"))}
    print("gl:", len(guides), "guides,", {k: len(v) for k, v in hatch.items()}, len(marks), "marks")
    return {"guides": guides, "hatch": hatch["hatch"], "accent": hatch["hatch-accent"], "marks": marks, "looks": looks}


def camera():
    cam = bpy.context.scene.camera
    m = cam.matrix_world
    col = lambda i: [round(v, 7) for v in m.col[i].xyz]
    return {"at": [round(v, 4) for v in cam.location], "right": col(0), "up": col(1), "back": col(2), "fov": math.degrees(2 * math.atan(36 / 1.6 / 2 / cam.data.lens))}


# ---------------------------------------------------------------- maps


def ffmpeg(raw, w, h, path, *codec):
    subprocess.run(["ffmpeg", "-hide_banner", "-loglevel", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{w}x{h}", "-i", "-", *codec, str(path)],
                   input=raw.tobytes(), check=True)


def floor_region(cam):
    """The part of the floor the camera sees, with a margin: x0, y0, x1, y1 in Blender units."""
    pts = []
    for c in cam.data.view_frame(scene=bpy.context.scene):
        d = cam.matrix_world.to_quaternion() @ c
        pts.append(cam.location + d * (-cam.location.z / d.z))
    m = 24
    return [math.floor(min(p.x for p in pts)) - m, math.floor(min(p.y for p in pts)) - m, math.ceil(max(p.x for p in pts)) + m, math.ceil(max(p.y for p in pts)) + m]


def is_leaf(o):
    return o.name.startswith(("gobo.leaf", "gobo.stem"))


def leaves_box():
    """Where the leaves' shadow falls on the floor, soft edge and all: x0, y0, x1, y1."""
    d = Vector(SUN_DIR)
    pts = [o.matrix_world @ v.co for o in bpy.context.scene.objects if is_leaf(o) for v in o.data.vertices]
    at = [(p.x - d.x / d.z * p.z, p.y - d.y / d.z * p.z) for p in pts]
    soft = 14
    return [round(f(p[k] for p in at) + s) for f, s in ((min, -soft), (max, soft)) for k in (0, 1)]


def maps(region):
    sc = bpy.context.scene
    x0, y0, x1, y1 = region
    ortho = bpy.data.objects.new("top", bpy.data.cameras.new("top"))
    sc.collection.objects.link(ortho)
    ortho.data.type, ortho.data.sensor_fit = "ORTHO", "HORIZONTAL"
    ortho.data.ortho_scale = x1 - x0
    ortho.data.clip_start, ortho.data.clip_end = 1, 4000
    ortho.location = ((x0 + x1) / 2, (y0 + y1) / 2, 2000)
    sc.camera = ortho
    white = bpy.data.materials.new("white")
    white.use_nodes = True
    nt = white.node_tree
    nt.nodes.clear()
    d, out = nt.nodes.new("ShaderNodeBsdfDiffuse"), nt.nodes.new("ShaderNodeOutputMaterial")
    d.inputs["Color"].default_value = (1, 1, 1, 1)
    nt.links.new(d.outputs[0], out.inputs[0])
    sc.view_layers[0].material_override = white
    sc.cycles.max_bounces = sc.cycles.diffuse_bounces = 0
    sc.cycles.samples = int(opt("--samples", 256))
    sc.cycles.use_adaptive_sampling = False
    sc.render.image_settings.file_format, sc.render.image_settings.color_depth = "OPEN_EXR", "32"
    world = sc.world.node_tree.nodes["Background"].inputs["Strength"]
    sky = world.default_value
    casters = [o for o in drawn() if not is_flat(o.name) and not o.name.startswith(("cell", "ground"))]
    gobos = [o for o in sc.objects if o.name.startswith("gobo")]
    fixed = [o for o in casters if group_of(o.name) == "still" and not is_ink(o.name) or group_of(o.name).endswith("-on")]
    for o in casters:
        o.visible_camera = False

    def shot(light, on, w):
        sc.render.resolution_x, sc.render.resolution_y = w, round(w * (y1 - y0) / (x1 - x0))
        world.default_value = sky if light == "sky" else 0
        for o in sc.objects:
            if o.type == "LIGHT":
                o.hide_render = (o.name == "sun") != (light == "sun")
        for o in casters + gobos:
            o.hide_render = o not in on
        path = Path(tempfile.gettempdir()) / f"gl-{light}.exr"
        sc.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)
        img = bpy.data.images.load(str(path), check_existing=False)
        W, H = img.size
        px = np.empty(W * H * 4, dtype=np.float32)
        img.pixels.foreach_get(px)
        bpy.data.images.remove(img)
        return px.reshape(H, W, 4)[::-1, :, 1]  # green stands for all: only the ratio is kept

    info = {}
    widths = {"field": 768, "contact": round((x1 - x0) * float(opt("--px-per-mm", 2.6)) / 8) * 8}
    leaves = [o for o in gobos if is_leaf(o)]
    bars = [o for o in gobos if not is_leaf(o)]
    shots = {
        "field": (("sun", "sun", bars), ("sky", "sky", gobos), ("leaves", "sun", leaves)),
        "contact": (("sun", "sun", fixed), ("sky", "sky", fixed)),
    }
    for name in shots:
        w = widths[name]
        ch = {}
        for key, light, on in shots[name]:
            free = shot(light, [], 256)
            if name == "field" and key == light:
                h, w0 = free.shape
                print(f"gl: open floor, {light}: centre {free[h // 2, w0 // 2]:.4f} corners", [round(float(free[a, b]), 4) for a in (4, h - 5) for b in (4, w0 - 5)])
            lit = shot(light, on, w)
            H, W = lit.shape
            yi, xi = np.linspace(0, free.shape[0] - 1, H), np.linspace(0, free.shape[1] - 1, W)
            rows = np.stack([np.interp(xi, np.arange(free.shape[1]), r) for r in free])
            y_lo = np.clip(yi.astype(int), 0, free.shape[0] - 2)
            f = (yi - y_lo)[:, None]
            base = rows[y_lo] * (1 - f) + rows[y_lo + 1] * f
            ch[key] = np.clip(lit / base, 0, 1)
            # Out of GPU memory, the denoiser hands back black and Blender carries on.
            assert np.median(ch[key]) > 0.9, f"{name}, {key}: mostly dark, so the render failed. See the log for ERROR lines."
        if name == "contact":  # noise near white would cost bytes and show as grain
            for k in ch:
                ch[k] = np.clip(ch[k] / 0.985, 0, 1)
        rgb = np.stack([ch["sun"], ch["sky"], ch.get("leaves", ch["sky"])], -1)
        raw = (np.sqrt(rgb) * 255 + 0.5).astype(np.uint8)
        H, W = raw.shape[:2]
        ffmpeg(raw, W, H, HERE / f"renders/{name}.png")
        ffmpeg(raw, W, H, OUT / f"{name}.avif", "-c:v", "libaom-av1", "-still-picture", "1", "-crf", opt("--crf", "20"), "-cpu-used", "4",
               # -color_range only tags the file; the filter is what converts the pixels to full range
               "-vf", "scale=out_range=pc:out_color_matrix=bt709", "-pix_fmt", "yuv444p", "-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "iec61966-2-1", "-color_range", "pc")
        info[name] = [W, H]
        print(f"gl: {name} {W}x{H} min sun {ch['sun'].min():.3f} min sky {ch['sky'].min():.3f}")
    return info


# ---------------------------------------------------------------- tone


LUT_N, LUT_LO, LUT_HI = 32, -11.0, 4.0


def lut():
    """Blender's view transform (AgX, Medium High Contrast) as a 3D table over log2 of scene light."""
    import PyOpenColorIO as ocio

    cfg = next(Path(bpy.utils.resource_path("LOCAL")).glob("datafiles/colormanagement/config.ocio"))
    c = ocio.Config.CreateFromFile(str(cfg))
    g = ocio.GroupTransform()
    space, log = c.getColorSpace(ocio.ROLE_SCENE_LINEAR).getName(), "AgX Log"
    g.appendTransform(ocio.LookTransform(src=space, dst=log, looks="AgX - Medium High Contrast"))
    view = ocio.DisplayViewTransform(src=log, display="sRGB", view="AgX")
    view.setLooksBypass(True)
    g.appendTransform(view)
    cpu = c.getProcessor(g).getDefaultCPUProcessor()
    ax = 2 ** (LUT_LO + (LUT_HI - LUT_LO) * np.arange(LUT_N, dtype=np.float32) / (LUT_N - 1))
    b, gg, r = np.meshgrid(ax, ax, ax, indexing="ij")
    px = np.stack([r, gg, b], -1).reshape(-1, 3).astype(np.float32).copy()
    cpu.applyRGB(px)
    raw = (np.clip(px, 0, 1) * 255 + 0.5).astype(np.uint8)
    ffmpeg(raw, LUT_N, LUT_N * LUT_N, OUT / "agx.png", "-pred", "mixed")
    grey = np.array([[v, v, v] for v in (0.01, 0.18, 0.5, 1.0)], dtype=np.float32)
    cpu.applyRGB(grey)
    print("gl: space", space, "greys", (grey[:, 0] * 255).round(1))


# ---------------------------------------------------------------- facts for the page


def facts(light, dark, palette, region, drawing):
    placed, cells = placement(light)
    lamps = {}
    for theme, m in (("light", light), ("dark", dark)):
        lamps[theme] = {
            "sunDir": SUN_DIR,
            "sun": [v * (1.6 if theme == "dark" else 2.0) for v in ((0.84, 0.9, 1.0) if theme == "dark" else (1.0, 0.82, 0.63))],
            "sky": [v * (0.5 if theme == "dark" else 0.3) for v in ((0.52, 0.56, 0.64) if theme == "dark" else (0.78, 0.82, 0.9))],
            "ground": [*[m.lin(v) for v in m.GROUND], 0.7, 0, 0.2 if theme == "dark" else 0.5],
            "lit": [m.lin(v) for v in m.LIT_RGB[:3]],
            "states": {b: {s: [m.over(c, m.PAGE)[:3] if c else None for c in v] for s, v in m.BUTTON_STATES[spec].items()} for b, spec in BUTTONS.items()},
            "track": [m.over(m.SPEC["switch-off"]["layers"][0]["bg"], m.PAGE)[:3], m.SWITCH_ON_RGB[:3]],
            "thumb": [m.SPEC["switch-off"]["layers"][1]["bg"][:3], [255, 255, 255]],
        }

    def rect(what, i=0):
        s, (l, t) = light.SPEC[what], placed[what]
        L = s["layers"][i]
        return {"c": [l + L["x"] + L["w"] / 2, -(t + L["y"] + L["h"] / 2)], "half": [L["w"] / 2, L["h"] / 2], "r": min(L["radius"], L["h"] / 2, L["w"] / 2)}

    def foot(what):
        s, (l, t) = light.SPEC[what], placed[what]
        return [l, -t, l + s["w"], -(t + s["h"])]

    pieces = {n: {"body": rect(s), "foot": foot(s), "cell": cells[s]} for n, s in {**BUTTONS, "switch": "switch-dark"}.items()}
    s, (l, t) = light.SPEC["checkbox-group"], placed["checkbox-group"]
    rows = [[l + L["x"], -(t + L["y"] - 4), l + T["x"] + T["w"], -(t + L["y"] + L["h"] + 4)] for L, T in zip(s["layers"], s["texts"])]
    track, thumb = light.SPEC["switch-dark"]["layers"]
    c = [light.GRID_W / 2, -light.GRID_H / 2]
    return {
        "camera": camera(), "drawing": drawing, "region": region, "leaves": leaves_box(), "exposure": 0.45, "lut": [LUT_N, LUT_LO, LUT_HI], "target": c,
        "key": {"at": [c[0] - 700, c[1] + 850, 1500], "r": 450, "power": 6e6, "color": [0.86, 0.92, 1.0]},
        "fill": {"at": [c[0] + 1150, c[1] - 500, 830], "r": 1000, "power": 2e6, "color": [0.92, 0.95, 1.0]},
        "palette": palette, "themes": lamps, "pieces": pieces, "rows": rows, "checksCell": cells["checkbox-group"],
        "thumbR": thumb["w"] / 2, "thumbTravel": 14, "body": light.BODY,
    }


def main():
    if ONLY in ("all", "lut"):
        lut()
        if ONLY == "lut":
            return
    dark = scene("dark")
    tick_variants(dark)
    looks = {o.name: look_of(o) for o in drawn()}
    light = scene("light")
    tick_variants(light)
    missing = [o.name for o in drawn() if o.name not in looks]
    assert not missing, f"not in the dark scene: {missing}"
    region = floor_region(bpy.context.scene.camera)
    print("gl: region", region)
    if ONLY in ("all", "maps"):
        cam = bpy.context.scene.camera
        maps(region)
        bpy.context.scene.camera = cam
    if ONLY in ("all", "mesh"):
        drawing = strokes(looks)
        palette = export_mesh(looks)
        (OUT / "scene.json").write_text(json.dumps(facts(light, dark, palette, region, drawing), separators=(",", ":")), encoding="utf-8")
        print("gl: palette", len(palette))


main()
