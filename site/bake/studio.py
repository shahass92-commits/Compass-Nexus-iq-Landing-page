"""Lights, camera and the two photographs of each icon: colour and depth."""
import math, os, tempfile, bpy
import kit
from kit import srgb
from mathutils import Vector

def world(sky=1.0):
    w = bpy.data.worlds.new("w"); bpy.context.scene.world = w; w.use_nodes = True; t = w.node_tree
    bg = t.nodes["Background"]; c = t.nodes.new("ShaderNodeTexCoord"); s = t.nodes.new("ShaderNodeSeparateXYZ"); r = t.nodes.new("ShaderNodeMapRange"); q = t.nodes.new("ShaderNodeValToRGB")
    # White behind the glass, cool grey round the sides: that is what draws the edge of a clear thing.
    r.inputs["From Min"].default_value = -1; t.links.new(c.outputs["Generated"], s.inputs[0]); t.links.new(s.outputs["Y"], r.inputs["Value"]); t.links.new(r.outputs[0], q.inputs[0]); t.links.new(q.outputs[0], bg.inputs[0])
    e = q.color_ramp.elements; e[0].position = 0.0; e[0].color = srgb(0xaab6cc); e[1].position = 1.0; e[1].color = (1, 1, 1, 1)
    for p, h in ((0.42, 0x7e8dab), (0.66, 0x93a2bf), (0.86, 0xf4f8ff)): x = e.new(p); x.color = srgb(h)
    bg.inputs[1].default_value = sky

def panel(w, h, x, y, z, color, k):
    """A soft box (k > 0) or a dark card (k = 0) that only the objects can see."""
    m = bpy.data.materials.new("p"); m.use_nodes = True; t = m.node_tree; t.nodes.clear()
    e = t.nodes.new("ShaderNodeEmission"); e.inputs[0].default_value = srgb(color); e.inputs[1].default_value = k; o = t.nodes.new("ShaderNodeOutputMaterial"); t.links.new(e.outputs[0], o.inputs[0])
    p = kit.mesh([(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(0, 1, 2, 3)], m, False)
    p.location = (x, -z, y); p.rotation_mode = "QUATERNION"; p.rotation_quaternion = (Vector((0, 0, 0)) - p.location).to_track_quat("Z", "Y")
    p.visible_camera = False; p["studio"] = 1
    return p

def studio(dist, aim=-0.06, eye=0.35, fov=28):
    world(0.62)
    panel(7, 4, -3, 9, 4, 0xffffff, 11); panel(3, 8, -9, 2.5, 4, 0xffffff, 5); panel(1.6, 7, 9, 2, 1.5, 0xffeadb, 3)
    panel(1.2, 6, 7, 1, -6, 0x9fc4ff, 7); panel(1.2, 6, -7, 1, -6, 0xffffff, 7)
    panel(12, 3, 0, -8, 5, 0x223052, 0.6)
    s = bpy.context.scene; s.render.resolution_x = s.render.resolution_y = 1000; c = bpy.data.cameras.new("c"); o = bpy.data.objects.new("c", c); bpy.context.collection.objects.link(o)
    c.angle = math.radians(fov); o.location = (0, -dist, eye); o.rotation_mode = "QUATERNION"; o.rotation_quaternion = (Vector((0, 0, aim)) - o.location).to_track_quat("-Z", "Y"); s.camera = o

def seen(o, p):
    """Where a point of an object falls in the picture: 0 to 1 from the left and from the top."""
    from bpy_extras.object_utils import world_to_camera_view
    bpy.context.view_layer.update(); v = world_to_camera_view(bpy.context.scene, bpy.context.scene.camera, o.matrix_world @ Vector(p)); return [round(v.x, 5), round(1 - v.y, 5)]

def shoot(path, px, samples):
    s = bpy.context.scene; s.render.engine = "CYCLES"; c = s.cycles; c.device = "CPU"; c.samples = samples; c.use_denoising = True; c.denoiser = "OPENIMAGEDENOISE"
    c.max_bounces = 24; c.transmission_bounces = 20; c.glossy_bounces = 8; c.transparent_max_bounces = 16; c.caustics_refractive = True; c.caustics_reflective = False; c.blur_glossy = 0.6; c.sample_clamp_indirect = 6
    c.use_adaptive_sampling = True; c.adaptive_threshold = 0.015
    s.render.threads_mode = "FIXED"; s.render.threads = int(os.environ.get("THREADS", "4")); s.render.resolution_x = s.render.resolution_y = px; s.render.film_transparent = True
    s.view_settings.view_transform = "Khronos PBR Neutral"; s.view_settings.exposure = 0.16; s.render.image_settings.file_format = "PNG"; s.render.image_settings.color_mode = "RGBA"; s.render.filepath = path
    bpy.ops.render.render(write_still=True)

def depth(path, px, dist, span=3.2):
    s = bpy.context.scene
    m = bpy.data.materials.new("d"); m.use_nodes = True; t = m.node_tree; t.nodes.clear()
    cam = t.nodes.new("ShaderNodeCameraData"); r = t.nodes.new("ShaderNodeMapRange"); e = t.nodes.new("ShaderNodeEmission"); o = t.nodes.new("ShaderNodeOutputMaterial")
    r.inputs["From Min"].default_value = dist + span / 2; r.inputs["From Max"].default_value = dist - span / 2; r.inputs["To Min"].default_value = 0.0
    t.links.new(cam.outputs["View Z Depth"], r.inputs["Value"]); t.links.new(r.outputs[0], e.inputs[0]); t.links.new(e.outputs[0], o.inputs[0])
    for x in list(bpy.data.objects):
        if x.get("studio") or x.get("ghost"): x.hide_render = True
        elif x.type in ("MESH", "CURVE", "FONT"):
            for q in range(len(x.data.materials)): x.data.materials[q] = m
            for sl in x.material_slots: sl.material = m
    s.view_layers[0].use_pass_combined = True; s.cycles.samples = 16; s.cycles.use_denoising = False; s.cycles.max_bounces = 0
    s.render.resolution_x = s.render.resolution_y = px; s.view_settings.view_transform = "Raw"; s.view_settings.exposure = 0; s.render.filepath = path
    bpy.ops.render.render(write_still=True)

def inter(weight=700):
    """Inter at one weight, cut from the variable font the page itself uses."""
    out = os.path.join(tempfile.gettempdir(), f"inter-{weight}.ttf")
    if not os.path.exists(out):
        from fontTools.ttLib import TTFont
        from fontTools.varLib.instancer import instantiateVariableFont
        f = instantiateVariableFont(TTFont(os.path.join(os.path.dirname(os.path.abspath(__file__)), "../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2")), {"wght": weight}); f.flavor = None; f.save(out)
    return out

def photograph(make, folder, name, dist, aim=-0.06, eye=0.35, px=800, samples=96):
    """Renders one model. Returns where its marked points fall in the picture."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for made in (kit._made, kit._ball, kit.MARKS): made.clear()
    root = kit.group(make()); root.rotation_euler = (math.pi / 2, 0, 0); studio(dist, aim, eye); marks = {k: seen(o, p) for k, (o, p) in kit.MARKS.items()}
    shoot(f"{folder}/{name}.png", px, samples); depth(f"{folder}/{name}-depth.png", 320, dist)
    return marks
