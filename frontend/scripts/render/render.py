"""Draws the site's pictures from the same 3D designs the live view uses.

They show designs, not photographs of finished work, and the site says so wherever it matters.

  node scripts/render/export.mts <models_dir>
  blender -b --factory-startup -P scripts/render/render.py -- <models_dir> <out_dir> [--draft] [shot ...]
"""

import json
import math
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Matrix, Vector, noise

args = sys.argv[sys.argv.index("--") + 1 :]
MODELS, OUT = Path(args[0]), Path(args[1])
DRAFT = "--draft" in args
ONLY = [a for a in args[2:] if not a.startswith("--")]
FABRICS = Path(__file__).resolve().parents[2] / "public" / "fabrics"
SURFACES = json.loads((MODELS / "surfaces.json").read_text())
PAPER, WARM, COOL = "#EFE6D6", "#FFEBD2", "#DCE9EA"


def lin(hex_value):
    c = [int(hex_value[i : i + 2], 16) / 255 for i in (1, 3, 5)]
    return [v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4 for v in c] + [1]


# --- materials -------------------------------------------------------------------


def shader(name, colour, roughness, metallic=0.0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == "BSDF_PRINCIPLED")
    bsdf.inputs["Base Color"].default_value = lin(colour)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat, mat.node_tree, bsdf


def picture(tree, file, tile, colour):
    n, link = tree.nodes, tree.links.new
    coord, scale, tex = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeMapping"), n.new("ShaderNodeTexImage")
    scale.inputs["Scale"].default_value = (1 / tile, 1 / tile, 1)
    tex.image = bpy.data.images.load(str(FABRICS / file), check_existing=True)
    if not colour:
        tex.image.colorspace_settings.name = "Non-Color"
    link(coord.outputs["UV"], scale.inputs["Vector"])
    link(scale.outputs["Vector"], tex.inputs["Vector"])
    return tex.outputs["Color"]


def fabric(slug, colour):
    s = SURFACES[slug]
    mat, tree, bsdf = shader(slug, colour, s["roughness"])
    n, link = tree.nodes, tree.links.new
    base = lin(colour)
    if s["sheen"]:
        bsdf.inputs["Sheen Weight"].default_value = s["sheen"]
        bsdf.inputs["Sheen Roughness"].default_value = 0.35
        bsdf.inputs["Sheen Tint"].default_value = [min(1, v * 1.5 + 0.1) for v in base[:3]] + [1]
    bsdf.inputs["Coat Weight"].default_value = s["polish"]
    bsdf.inputs["Coat Roughness"].default_value = 0.35
    relief = n.new("ShaderNodeNormalMap")
    relief.inputs["Strength"].default_value = s["relief"]
    link(picture(tree, f"{slug}.webp", s["tile"], False), relief.inputs["Color"])
    link(relief.outputs["Normal"], bsdf.inputs["Normal"])
    if s["nap"]:
        mix = n.new("ShaderNodeVectorMath")
        mix.operation = "MULTIPLY"
        mix.inputs[1].default_value = [v * 1.27 for v in base[:3]]
        link(picture(tree, "nap.webp", 0.9, True), mix.inputs[0])
        link(mix.outputs[0], bsdf.inputs["Base Color"])
    return mat


def plaster(colour):
    mat, tree, bsdf = shader("plaster", colour, 0.92)
    n, link = tree.nodes, tree.links.new
    tex, bump = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeBump")
    tex.inputs["Scale"].default_value, tex.inputs["Detail"].default_value = 14, 8
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.18, 0.01
    coord = n.new("ShaderNodeTexCoord")
    link(coord.outputs["Object"], tex.inputs["Vector"])
    link(tex.outputs[0], bump.inputs["Height"])
    link(bump.outputs["Normal"], bsdf.inputs["Normal"])
    return mat


def wood(colour, along=(1.0, 14.0, 14.0), roughness=0.42):
    mat, tree, bsdf = shader("wood", colour, roughness)
    n, link = tree.nodes, tree.links.new
    coord, scale, tex, ramp = (n.new(f"ShaderNode{k}") for k in ("TexCoord", "Mapping", "TexNoise", "ValToRGB"))
    scale.inputs["Scale"].default_value = along
    tex.inputs["Scale"].default_value, tex.inputs["Detail"].default_value = 2.2, 9
    tex.inputs["Distortion"].default_value = 0.6
    base = lin(colour)
    for e, k, at in zip(ramp.color_ramp.elements, (0.55, 1.35), (0.32, 0.7)):
        e.color, e.position = [v * k for v in base[:3]] + [1], at
    link(coord.outputs["Object"], scale.inputs["Vector"])
    link(scale.outputs["Vector"], tex.inputs["Vector"])
    link(tex.outputs[0], ramp.inputs[0])
    link(ramp.outputs[0], bsdf.inputs["Base Color"])
    return mat


# --- things ----------------------------------------------------------------------


def mesh_object(name, verts, faces, mat, uv=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(verts, [], faces)
    if uv is not None:
        layer = mesh.uv_layers.new(name="uv")
        loops = np.empty(len(mesh.loops), np.int32)
        mesh.loops.foreach_get("vertex_index", loops)
        layer.data.foreach_set("uv", uv[loops].ravel())
    mesh.polygons.foreach_set("use_smooth", [True] * len(mesh.polygons))
    mesh.materials.append(mat)
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    return obj


def sofa(slug, at=(0, 0), turn=0.0):
    info = json.loads((MODELS / f"{slug}.json").read_text())
    data = (MODELS / f"{slug}.bin").read_bytes()
    leg = info["leg"]
    main = fabric(info["fabric"], info["colour"])
    mats = {
        "fabric": main,
        "piping": main,
        "accent": fabric("velvet", info["cushion"]),
        "legs": shader("leg", leg["hex"], leg["roughness"], leg["metalness"])[0],
    }
    place = Matrix.Translation((at[0], at[1], 0)) @ Matrix.Rotation(math.radians(turn), 4, "Z")
    for m in info["meshes"]:
        get = lambda key, kind: np.frombuffer(data, kind, m[key]["count"], m[key]["offset"])
        p = get("position", np.float32).reshape(-1, 3)
        verts = np.stack([p[:, 0], -p[:, 2], p[:, 1]], 1)  # Blender's up is z
        # Edges shared by two sides are stored twice. Joining them keeps cushions smooth.
        _, first, same = np.unique(np.round(verts, 5), axis=0, return_index=True, return_inverse=True)
        faces = same.reshape(-1)[get("index", np.uint32)].reshape(-1, 3)
        faces = faces[(faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 0] != faces[:, 2])]
        uv = get("uv", np.float32).reshape(-1, 2)[first]
        obj = mesh_object(m["name"], verts[first].tolist(), faces.tolist(), mats[m["name"]], uv)
        obj.matrix_world = place
        if m["name"] in ("fabric", "accent"):
            sub = obj.modifiers.new("smooth", "SUBSURF")
            sub.levels = sub.render_levels = 1
    return info["size"]


def box(size, at, mat, bevel=0.0, turn=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at, rotation=(0, 0, math.radians(turn)))
    obj = bpy.context.object
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    if bevel:
        b = obj.modifiers.new("bevel", "BEVEL")
        b.width, b.segments = bevel, 4
        bpy.ops.object.shade_smooth()
    return obj


def turned(profile, at, mat):
    """A round object from its outline: (radius, height) points."""
    steps, verts, faces = 64, [], []
    for r, z in profile:
        verts += [(math.cos(a) * r + at[0], math.sin(a) * r + at[1], z + at[2]) for a in (i * math.tau / steps for i in range(steps))]
    for i in range(len(profile) - 1):
        faces += [(i * steps + s, i * steps + (s + 1) % steps, (i + 1) * steps + (s + 1) % steps, (i + 1) * steps + s) for s in range(steps)]
    return mesh_object("turned", verts, faces, mat)


def light(at, target, size, power, colour=WARM):
    data = bpy.data.lights.new("area", "AREA")
    data.shape, data.size, data.size_y = "RECTANGLE", *size
    data.energy, data.color = power, lin(colour)[:3]
    obj = bpy.data.objects.new("area", data)
    obj.location = at
    obj.rotation_euler = (Vector(target) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(obj)


def sun_through_window(azimuth, height, power, panes=(3, 4), centre=(-3.4, -1.6, 2.0)):
    """Late sun through a paned window, which throws soft squares of light across the wall."""
    data = bpy.data.lights.new("sun", "SUN")
    data.energy, data.angle, data.color = power, math.radians(1.4), lin("#FFD9A6")[:3]
    obj = bpy.data.objects.new("sun", data)
    direction = Vector((math.cos(math.radians(azimuth)), math.sin(math.radians(azimuth)), -math.tan(math.radians(height))))
    obj.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(obj)
    dark = shader("frame", "#201810", 1)[0]
    c = Vector(centre)
    across = Vector((-direction.y, direction.x, 0)).normalized()
    up = Vector((0, 0, 1))
    w, h, bar = 1.5, 2.3, 0.05

    def slab(du, dv, su, sv):
        o = box((su, 0.02, sv), c + across * du + up * dv, dark)
        o.rotation_euler = (0, 0, math.atan2(across.y, across.x))
        o.visible_camera = False

    for i in range(panes[0] + 1):
        slab(-w / 2 + w * i / panes[0], 0, bar, h)
    for i in range(panes[1] + 1):
        slab(0, -h / 2 + h * i / panes[1], w, bar)
    for du, dv, su, sv in ((-w / 2 - 4, 0, 8, 12), (w / 2 + 4, 0, 8, 12), (0, h / 2 + 3, w, 6), (0, -h / 2 - 3, w, 6)):
        slab(du, dv, su, sv)


def camera(at, target, lens, shift=(0, 0), blur=None):
    data = bpy.data.cameras.new("cam")
    data.lens = lens
    data.shift_x, data.shift_y = shift
    if blur:
        data.dof.use_dof = True
        data.dof.focus_distance = (Vector(target) - Vector(at)).length
        data.dof.aperture_fstop = blur
    obj = bpy.data.objects.new("cam", data)
    obj.location = at
    obj.rotation_euler = (Vector(target) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(obj)
    bpy.context.scene.camera = obj


def reset(fill=0.25, exposure=0.0):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    prefs = bpy.context.preferences.addons["cycles"].preferences
    prefs.compute_device_type = "OPTIX"
    prefs.get_devices()
    for d in prefs.devices:
        d.use = d.type == "OPTIX"
    s.cycles.device = "GPU"
    s.cycles.samples = 32 if DRAFT else 220
    s.cycles.use_denoising = True
    s.view_settings.view_transform = "AgX"
    s.view_settings.look = "AgX - Medium High Contrast"
    s.view_settings.exposure = exposure
    world = bpy.data.worlds.new("w")
    s.world = world
    world.use_nodes = True
    sky = next(x for x in world.node_tree.nodes if x.type == "BACKGROUND")
    sky.inputs[0].default_value, sky.inputs[1].default_value = lin("#F4E8D0"), fill


def render(name, w, h):
    s = bpy.context.scene
    s.render.resolution_x, s.render.resolution_y = w, h
    s.render.resolution_percentage = 40 if DRAFT else 100
    s.render.image_settings.file_format = "PNG"
    s.render.filepath = str(OUT / f"{name}.png")
    bpy.ops.render.render(write_still=True)
    print("RENDERED", name, flush=True)


# --- scenes ----------------------------------------------------------------------


def seamless(colour=PAPER):
    """A photographer's paper backdrop: floor curving up into wall."""
    seg = 24
    profile = [(-9, 0), (0.9, 0)]
    profile += [(0.9 + 1.6 * math.sin(a), 1.6 - 1.6 * math.cos(a)) for a in (i * math.pi / 2 / seg for i in range(1, seg + 1))]
    profile += [(2.5, 9)]
    verts = [v for y, z in profile for v in ((-14, y, z), (14, y, z))]
    faces = [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(profile) - 1)]
    mesh_object("paper", verts, faces, shader("paper", colour, 0.95)[0])


def studio(slug, view):
    """One design on paper: from the front corner, or straight on."""
    seamless()
    size = sofa(slug)
    middle = -(size["front"] + size["back"]) / 2
    # Corner sofas are seen from their open side. The others alternate, so a page of them does not march.
    side = -1 if slug in ("corner-sofa", "open-end-corner-sofa", "slim-arm-two-seater", "rolled-arm-three-seater", "small-curved-sofa") else 1
    three_sided = "u-shaped" in slug
    light((-3.4 * side, middle - 3.2, 3.9), (0, middle, 0.4), (2.2, 2.2), 560)
    light((4 * side, middle - 2.6, 2), (0, middle, 0.5), (3, 3), 130, COOL)
    light((0, 1.6, 4), (0, middle, 0.6), (3, 1), 90)
    # Sized to the diagonal, so a small sofa looks smaller than a large one but never lost.
    span = math.hypot(size["width"], size["depth"] * 0.75)
    reach = 1.75 + span * 1.42
    angle = math.radians((-16 if three_sided else -34) * side if view == "corner" else 0)
    direction = Vector((-math.sin(angle), -math.cos(angle), (0.52 if three_sided else 0.36) if view == "corner" else 0.2))
    target = Vector((0, middle * 0.85, 0.36))
    at = target + direction.normalized() * reach
    camera(at, target, 58)
    render(f"{slug}-{view}", 1600, 1200)


def room(wall, floor, panels=False, width=16, back=0.0):
    floor_mat = wood(floor, along=(1.2, 9, 1))
    for i in range(34):
        box((width, 0.178, 0.02), (0, back - 0.09 - i * 0.18, -0.01), floor_mat, 0.002)
    wall_mat = plaster(wall)
    box((width, 0.1, 5), (0, back + 0.05, 2.5), wall_mat)
    box((width, 0.03, 0.16), (0, back - 0.012, 0.08), wall_mat, 0.006)
    if panels:
        for i in range(-4, 5):
            x, w, h, z = i * 1.55, 1.2, 1.95, 1.62
            for sx, sz, dx, dz in ((w, 0.03, 0, h / 2), (w, 0.03, 0, -h / 2), (0.03, h, -w / 2, 0), (0.03, h, w / 2, 0)):
                box((sx + 0.03 * (sz == 0.03), 0.03, sz), (x + dx, back - 0.008, z + dz), wall_mat, 0.008)


def rug(colour, size, at, turn=0.0):
    mat = fabric("boucle", colour)
    verts, faces, nx, ny = [], [], 60, 40
    uv = []
    for j in range(ny + 1):
        for i in range(nx + 1):
            px, py = (i / nx - 0.5) * size[0], (j / ny - 0.5) * size[1]
            edge = min(1, 14 * min(i / nx, 1 - i / nx, j / ny, 1 - j / ny))
            verts.append((px, py, 0.004 + 0.016 * edge**0.5))
            uv.append((px, py))
    faces = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    obj = mesh_object("rug", verts, faces, mat, np.array(uv, np.float32))
    obj.location, obj.rotation_euler = (*at, 0), (0, 0, math.radians(turn))


def floor_lamp(at, power=26):
    brass = shader("brass", "#B98A42", 0.28, 1)[0]
    turned([(0, 0), (0.15, 0), (0.15, 0.015), (0.02, 0.03), (0.011, 0.05), (0.011, 1.5), (0, 1.5)], (*at, 0), brass)
    shade, tree, bsdf = shader("shade", "#F0E2C6", 0.9)
    bsdf.inputs["Emission Color"].default_value = lin("#FFD8A0")
    bsdf.inputs["Emission Strength"].default_value = 1.6
    turned([(0.2, 1.36), (0.14, 1.68)], (*at, 0), shade)
    bulb = bpy.data.lights.new("bulb", "POINT")
    bulb.energy, bulb.color, bulb.shadow_soft_size = power, lin("#FFCF92")[:3], 0.06
    obj = bpy.data.objects.new("bulb", bulb)
    obj.location = (*at, 1.5)
    bpy.context.collection.objects.link(obj)


def side_table(at, height=0.46, vase="#D9CDB6"):
    top = wood("#4B2B14", along=(3, 14, 1))
    turned([(0, height), (0.23, height), (0.24, height - 0.012), (0.23, height - 0.028), (0.03, height - 0.04), (0.024, 0.05), (0.16, 0.02), (0.16, 0), (0, 0)], (*at, 0), top)
    clay = plaster(vase)
    turned([(0, 0), (0.05, 0), (0.085, 0.05), (0.09, 0.11), (0.06, 0.17), (0.028, 0.21), (0.034, 0.24), (0.026, 0.235)], (at[0] - 0.04, at[1], height), clay)
    twig = shader("twig", "#5E4A2E", 0.9)[0]
    leaf = shader("leaf", "#6E7A55", 0.7)[0]
    for k in range(5):
        lean = Vector((math.cos(k * 2.4) * 0.3, math.sin(k * 2.4) * 0.2, 1)).normalized()
        start = Vector((at[0] - 0.04, at[1], height + 0.2))
        long = 0.42 + 0.07 * math.sin(k * 3.1)
        points = [start + lean * long * t + Vector((lean.x, lean.y, 0)) * 0.35 * t * t for t in np.linspace(0, 1, 9)]
        curve = bpy.data.curves.new("twig", "CURVE")
        curve.dimensions, curve.bevel_depth = "3D", 0.0022
        spline = curve.splines.new("POLY")
        spline.points.add(len(points) - 1)
        for point, target in zip(spline.points, points):
            point.co = (*target, 1)
        curve.materials.append(twig)
        bpy.context.collection.objects.link(bpy.data.objects.new("twig", curve))
        for i, p in enumerate(points[3:]):
            bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=1, location=p)
            o = bpy.context.object
            o.scale = (0.03, 0.012, 0.004)
            o.rotation_euler = (0.5 * math.sin(i * 2 + k), 0.6 * math.cos(i * 1.7), i * 2.4 + k)
            o.data.materials.append(leaf)
            bpy.ops.object.shade_smooth()


def hero(name, w, h, cam):
    reset(0.14, 0.45)
    room("#12464B", "#4A2D18", panels=True, back=0.62)
    rug("#CDBB98", (3.6, 2.3), (0.05, -0.75))
    sofa("soft-arm-three-seater")
    floor_lamp((1.5, 0.2))
    sun_through_window(28, 27, 5.5, centre=(-3.6, -1.9, 2.35))
    light((3.6, -4.2, 2.6), (0, 0, 0.6), (3, 3), 62, "#CFE3E2")
    light((-3.5, -4.4, 2.6), (0, 0, 0.6), (2.4, 2.4), 70)
    camera(*cam)
    render(name, w, h)


def corner_room():
    reset(0.5, 0.75)
    room("#E4D8C2", "#6B4526", back=0.62)
    rug("#E8DDC6", (3.4, 2.6), (-0.35, -1.35))
    sofa("corner-sofa")
    side_table((-1.75, 0.0), vase="#12464B")
    sun_through_window(24, 26, 5, centre=(-3.9, -1.7, 2.3))
    light((3, -5, 3), (0, 0, 0.5), (3, 3), 110, COOL)
    camera((-2.35, -5.3, 1.62), (0.08, -0.35, 0.72), 40)
    render("room-corner", 2000, 1250)


def curved_room():
    reset(0.4, 0.9)
    room("#8E9A88", "#5A3A22", back=1.5)
    rug("#D8CBB0", (3.8, 2.6), (0, -0.9))
    sofa("curved-sofa")
    floor_lamp((1.5, 0.75))
    side_table((-1.5, -0.2), vase="#C6A36A")
    sun_through_window(30, 28, 5, centre=(-3.7, -1.6, 2.6))
    light((3.4, -4.4, 2.8), (0, 0, 0.5), (3, 3), 90, COOL)
    camera((1.35, -5.1, 1.35), (0.02, 0, 0.74), 58)
    render("room-curved", 1600, 1800)


def leather_room():
    reset(0.3, 0.55)
    room("#5A3622", "#3A2414", panels=True, back=0.62)
    rug("#C6B48F", (3.6, 2.4), (0, -0.85))
    sofa("rolled-arm-three-seater")
    floor_lamp((1.62, 0.18), 34)
    sun_through_window(26, 27, 6.5, centre=(-3.6, -1.9, 2.3))
    light((3.6, -4.2, 2.8), (0, 0, 0.6), (3, 3), 95, "#E8E2D6")
    camera((-1.5, -5.0, 1.3), (0.05, -0.05, 0.7), 44)
    render("room-leather", 2000, 1250)


def detail(name, slug, at, target, lens=85, w=1500, h=1500):
    """Close enough to see the cloth and piping."""
    reset(0.18)
    seamless()
    sofa(slug)
    light((-2.6, -2.2, 2.3), (0, 0, 0.5), (0.9, 0.9), 210)
    light((2.6, -2.6, 1.8), (0, 0, 0.5), (2, 2), 45, COOL)
    camera(at, target, lens, blur=2.8)
    render(name, w, h)


def cloth(slug, colour, folds=1.0):
    """A close-up of fabric lying in soft folds."""
    reset(0.2)
    nx, ny = 460, 280
    verts, uv = [], []
    for j in range(ny + 1):
        for i in range(nx + 1):
            x, y = (i / nx - 0.5) * 1.6, (j / ny - 0.5) * 1.0
            warp = noise.noise(Vector((x * 1.7, y * 1.3, 2.0))) * 0.55
            ridge = (0.5 + 0.5 * math.sin((x * 0.86 + y * 0.5 + warp * 0.32) * 34)) ** 1.8
            soft = noise.noise(Vector((x * 3.1, y * 2.7, 7.0)))
            verts.append((x, y, folds * (0.075 * ridge * (0.7 + 0.6 * soft) + 0.02 * soft)))
            uv.append((x, y))
    faces = [(j * (nx + 1) + i, j * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i + 1, (j + 1) * (nx + 1) + i) for j in range(ny) for i in range(nx)]
    mesh_object("cloth", verts, faces, fabric(slug, colour), np.array(uv, np.float32))
    light((-2.0, 1.1, 0.85), (0, 0, 0), (0.6, 0.6), 85)
    light((1.4, -1.2, 1.6), (0, 0, 0), (1.5, 1.5), 12, "#EAF1F0")
    camera((0, -0.12, 0.92), (0, 0, 0), 50)
    render(f"fabric-{slug}", 2400, 1200)


SHOTS = {
    "hero-wide": lambda: hero("hero-wide", 2560, 1280, ((0.15, -6.6, 1.15), (0.15, 0, 1.12), 45, (-0.17, -0.03))),
    "hero-tall": lambda: hero("hero-tall", 1080, 1920, ((0.05, -8.2, 1.15), (0.05, 0, 1.12), 55, (0, 0.1))),
    "room-corner": corner_room,
    "room-curved": curved_room,
    "room-leather": leather_room,
    "detail-arm": lambda: detail("detail-arm", "rolled-arm-three-seater", (-2.05, -1.75, 1.12), (-0.98, -0.32, 0.55), 70),
    "detail-seat": lambda: detail("detail-seat", "corner-sofa", (-0.95, -1.75, 1.2), (0.05, 0.0, 0.52), 70),
    "detail-back": lambda: detail("detail-back", "curved-sofa", (-1.35, -1.9, 1.1), (-0.1, 0.12, 0.6), 60),
}
for file in sorted(MODELS.glob("*.bin")):
    for angle in ("corner", "front"):
        SHOTS[f"{file.stem}-{angle}"] = lambda s=file.stem, a=angle: (reset(0.16), studio(s, a))
for slug, colour, folds in (
    ("velvet", "#0f4a50", 1.1), ("chenille", "#a5673f", 0.7), ("boucle", "#e2d6be", 0.6), ("linen", "#c6b48f", 0.8),
    ("leather", "#784825", 0.8), ("leatherette", "#5a3a26", 0.75), ("suede", "#a87c4c", 0.9),
):
    SHOTS[f"fabric-{slug}"] = lambda s=slug, c=colour, f=folds: cloth(s, c, f)

OUT.mkdir(parents=True, exist_ok=True)
for key, shot in SHOTS.items():
    if not ONLY or key in ONLY:
        shot()
