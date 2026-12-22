"""Procedural build of "Lou", the chain-smoking brown mackerel tabby.

Run:  blender --background --python blender/build_tabby_cat.py
Env:  LOU_FAST=1      1024 textures, fewer AO samples, quick preview (for iteration)
      LOU_NO_RENDER=1 skip the Cycles preview render
      LOU_PAW_PREVIEW=<dir>  render the paws + pads in the workbench after the body is built, then stop (10 s instead of 5 min)
      LOU_BODY_PREVIEW=<dir> render the whole body and head (with ears) in the workbench from nine views, then stop (about 30 s)
      LOU_ANIM_PREVIEW=<dir> author the clips named in LOU_ANIM_CLIPS (default all) on the bare skinned body and render LOU_ANIM_N (8) frames of each in the
                             workbench from the views in LOU_ANIM_VIEWS (side,q34,top; also front) over a floor, then stop (skips the 4-minute texture bake);
                             LOU_ANIM_RANGE=a,b samples the clip from fraction a to b instead of all of it

Writes blender/tabby_cat.blend, public/models/tabby_cat.glb (WebP textures + Draco) and
blender/preview.png.

Game contract kept from the first model (src/ relies on it):
  bones Root Spine Neck Head Tail1-3 Leg_FL/FR/BL/BR (extra bones are children of these),
  actions Idle Walk Puff Beg Steal VapeRip (+ Run Jump Pounce Sit Eat Drive Flop Dance Trot),
  meshes named Cig* / Vape*, material CigEmber, empties CigTip / VapeTip on the Head bone,
  cat faces -Y (glTF +Z), feet at z=0, head centre (0,-0.262,0.542), eyes (+-0.053,-0.352,0.556),
  collar ring z 0.415 around y -0.218 (r 0.084), tag (0,-0.306,0.382),
  muzzle (round 4, the longer wedge): nose leather centre (0,-0.405,0.506), mouth centre (0,-0.4055,0.482),
  chin (0,-0.354,0.462); cig root (-0.028,-0.378,0.4755) with CigTip at the ember 0.104 along CIG_DIR, VapeTip at
  the vape root (0.025,-0.377,0.4745). src/catLook.ts mirrors NOSE, CHIN and the mouth line (z 0.478) for the fur.
src/catLook.ts also uses: CatBody, CatFurShell (low-poly skinned copy of the body for shell fur),
  materials TabbyFur / LidFur / EarFur / CatEye / NoseLeather, bones Lid_L/R Ear_L/R Tail3/4 Belly,
  and draws the pupil itself (the exported iris texture has none).
"""

import math
import os
import time

import bmesh
import bpy
import numpy as np
from mathutils import Euler, Matrix, Quaternion, Vector
from mathutils.bvhtree import BVHTree

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(SCRIPT_DIR)
GLB_OUT = os.path.join(PROJECT_DIR, "public", "models", "tabby_cat.glb")
BLEND_OUT = os.path.join(SCRIPT_DIR, "tabby_cat.blend")
PREVIEW_OUT = os.path.join(SCRIPT_DIR, "preview.png")
# The coat the game shipped until 12-10 (warm golden brown), painted on the same mesh and UV layout, shown with `?coat=classic`.
COAT_CLASSIC_OUT = os.path.join(PROJECT_DIR, "public", "models", "lou_coat_classic.webp")
WRITE_CLASSIC = os.environ.get("LOU_NO_CLASSIC", "") != "1"

FAST = os.environ.get("LOU_FAST", "") == "1"
NO_RENDER = os.environ.get("LOU_NO_RENDER", "") == "1"
TEX = 1024 if FAST else 2048
FPS = 24
T0 = time.time()


def log(*args):
    print("[lou %6.1fs]" % (time.time() - T0), *args, flush=True)


# ---------------------------------------------------------------------------------------------
# Anatomy constants (Blender space, metres; cat faces -Y, left side of the cat is +X)
# ---------------------------------------------------------------------------------------------
HEAD_C = Vector((0.0, -0.262, 0.542))
EYE_R = 0.0250              # 12-22: measured on his photo, the eye opening is 0.38 x 0.29 of the distance between the eyes (ours was 0.27 x 0.25)
EYE_C = {1: Vector((0.054, -0.3400, 0.553)), -1: Vector((-0.054, -0.3400, 0.553))}  # the cornea stays where it was; the ball grew backwards
EYE_OUT_DEG = 15.0          # eyes face forward, splayed out a little
# Upper-lid line (elevation of the lid edge on the front meridian, degrees). Lou's eyes are big, round and open (12-02:
# lids raised from 38/31 so the green shows all round the pupil, no more permanent scowl); his right eye (-X) is still
# a touch more closed than the left, as in the photos. src/catLook.ts mirrors these (blink angle = LID_UP_ELEV + 42 + 4).
# 12-10 (L1): almond, half-lidded (the face photo): the upper lid edge 7 degrees lower, the lower lid 8 degrees higher
LID_UP_ELEV = {1: 38.0, -1: 36.0}     # 12-22: the lid takes a little off the top of each eye (without it he stared)
LID_UP_TILT = 44.0         # 12-22: was 26; a flat upper lid made a straight line across the eye and he looked angry
LID_LO_ELEV = -33.0
LID_LO_TILT = 38.0
LID_OPEN_DEG = 50.0          # 12-10: the lid opening in the skin ends this many degrees sideways of the eye's forward axis...
LID_OPEN_RAMP = 16.0         # ...closing over this many more (a funnel, not a wall)

# Muzzle (11/26 round 4, from Jarret's face photo): a longer wedge, not a round button. The nose leather sits
# 16 mm further forward and 15 mm lower on a long, straight, sloping bridge; the whisker pads are longer, slimmer
# ovals angled in towards the nose (the wedge seen from the front); the chin sits back under the mouth.
NOSE_C = Vector((0.0, -0.405, 0.501))       # nose leather centre (12-22: 5 mm lower with the muzzle: his bridge is long)
NOSE_TILT = 18.0                            # degrees the leather tips down
NOSE_SIZE = Vector((0.88, 0.82, 0.86))      # 12-22: smaller and flatter, as on the real Lou
BRIDGE_PTS = [(0.0, -0.338, 0.563), (0.0, -0.375, 0.539), (0.0, -0.399, 0.513)]   # between the eyes -> nose top
BRIDGE_RAD = [0.022, 0.0215, 0.0160]      # 12-22: flat and narrow (it was a smooth bulb between the eyes)
PAD_C = {s: Vector((0.0215 * s, -0.377, 0.485)) for s in (1, -1)}
PAD_R = Vector((0.0290, 0.038, 0.027))
PAD_YAW = 16.0                              # degrees each pad's front turns in towards the nose
CHIN_C = Vector((0.0, -0.357, 0.461))
CHIN_R = Vector((0.027, 0.027, 0.016))
# mouth line, one side (x for s=+1): philtrum foot -> corner. The cig and vape roots sit just inside the corners.
MOUTH_PTS = [(0.0, -0.4055, 0.477), (0.009, -0.4035, 0.4725), (0.019, -0.3965, 0.4695), (0.028, -0.3855, 0.4705)]
MOUTH_TOP = Vector((0.0, -0.406, 0.486))    # bottom of the nose -> philtrum foot


def pad_rot(s):
    """Rotation of whisker pad s: local +Y (back) turns so the pad's front points in towards the nose."""
    return Matrix.Rotation(math.radians(-PAD_YAW * s), 3, "Z")

FRONT_X = 0.085
HIND_X = 0.092
# 12-10 (L2b): where the toe lobes sit on every paw (x offsets from the paw's middle; y of the lobes' centres, front and hind). The paw pads below follow them.
PAW_TOE_DX = (-0.0293, -0.0098, 0.0098, 0.0293)
PAW_PAD_DX = (-0.0255, -0.0100, 0.0100, 0.0255)  # the toe beans sit a little inside the toe lobes: the sole curves up at the paw's flank
PAW_TOE_Y_FRONT = -0.2565
PAW_TOE_Y_HIND = 0.1255
# joints per leg: (top, mid, low, paw-end), sole contact point and toe tip
LEG_GEO = {}
for _s, _lab in ((1, "L"), (-1, "R")):
    fx = FRONT_X * _s
    hx = HIND_X * _s
    LEG_GEO["F" + _lab] = dict(
        top=Vector((fx * 0.88, -0.158, 0.300)), mid=Vector((fx + 0.002 * _s, -0.166, 0.172)),
        low=Vector((fx, -0.186, 0.056)), toe=Vector((fx, -0.248, 0.017)),
        sole=Vector((fx, -0.214, 0.0)), paw=Vector((fx, -0.214, 0.023)), side=_s, front=True,
    )
    LEG_GEO["B" + _lab] = dict(
        top=Vector((hx, 0.180, 0.290)), mid=Vector((hx + 0.006 * _s, 0.140, 0.178)),
        low=Vector((hx, 0.218, 0.096)), toe=Vector((hx - 0.002 * _s, 0.128, 0.017)),
        sole=Vector((hx - 0.002 * _s, 0.168, 0.0)), paw=Vector((hx - 0.002 * _s, 0.168, 0.023)), side=_s, front=False,
    )

TAIL_PTS = [(0.0, 0.258, 0.330), (0.0, 0.345, 0.390), (0.020, 0.425, 0.490), (0.030, 0.452, 0.600),
            (0.020, 0.425, 0.700), (0.002, 0.392, 0.745), (-0.020, 0.356, 0.760)]
TAIL_RAD = [0.050, 0.047, 0.043, 0.040, 0.037, 0.033, 0.026]   # 12-22: a fuller tom's tail (it read as a flat blade while walking)

NECK_PTS = [(0.0, -0.168, 0.305), (0.0, -0.203, 0.383), (0.0, -0.220, 0.418), (0.0, -0.256, 0.492)]
NECK_RAD = [0.112, 0.090, 0.073, 0.078]       # 12-10 (L3): a thicker neck that runs into the shoulders (was 0.100 / 0.079 / 0.070 / 0.079)

CIG_ROOT = Vector((-0.025, -0.378, 0.4705))     # just inside his right mouth corner (was (-0.028, -0.366, 0.491))
CIG_DIR = Vector((-0.46, -0.86, -0.18)).normalized()
VAPE_ROOT = Vector((0.022, -0.377, 0.4695))     # left corner (was (0.024, -0.365, 0.490))
VAPE_DIR = Vector((0.34, -0.90, -0.26)).normalized()


def smooth01(e0, e1, x):
    t = min(1.0, max(0.0, (x - e0) / (e1 - e0)))
    return t * t * (3.0 - 2.0 * t)


def eye_frame(s):
    """Unit vectors for one eye: forward (out of the face), u (towards +X), up."""
    a = math.radians(EYE_OUT_DEG) * s
    fwd = Vector((math.sin(a), -math.cos(a), 0.0)).normalized()
    up = Vector((0.0, 0.0, 1.0))
    u = up.cross(fwd).normalized() * -1.0  # points to +X
    if u.x < 0:
        u = -u
    up = fwd.cross(u).normalized()
    if up.z < 0:
        up = -up
    return fwd, u, up


# ---------------------------------------------------------------------------------------------
# Generic mesh helpers
# ---------------------------------------------------------------------------------------------
def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.render.fps = FPS


def link(obj):
    bpy.context.scene.collection.objects.link(obj)
    return obj


def set_smooth(obj):
    if obj.type == "MESH":
        obj.data.polygons.foreach_set("use_smooth", [True] * len(obj.data.polygons))


def activate(obj):
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True)
    bpy.context.view_layer.objects.active = obj


def apply_mod(obj, mod):
    activate(obj)
    bpy.ops.object.modifier_apply(modifier=mod.name)


def mesh_obj(name, bm):
    me = bpy.data.meshes.new(name)
    bm.to_mesh(me)
    bm.free()
    obj = bpy.data.objects.new(name, me)
    link(obj)
    set_smooth(obj)
    return obj


def make_mat(name, color, roughness=0.5, metallic=0.0, emission=None, emission_strength=0.0,
             coat=0.0, coat_rough=0.05, spec=0.5, sheen=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Specular IOR Level"].default_value = spec
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    if coat > 0:
        bsdf.inputs["Coat Weight"].default_value = coat
        bsdf.inputs["Coat Roughness"].default_value = coat_rough
    if sheen > 0:
        bsdf.inputs["Sheen Weight"].default_value = sheen
        bsdf.inputs["Sheen Roughness"].default_value = 0.45
    return mat


def srgb_to_lin(c):
    return tuple(((x + 0.055) / 1.055) ** 2.4 if x > 0.04045 else x / 12.92 for x in c)


def create_ellipsoid(name, center, radii, segs=24, rings=16, rot=(0, 0, 0), deform_fn=None):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=segs, v_segments=rings, radius=1.0)
    for v in bm.verts:
        p = Vector((v.co.x * radii[0], v.co.y * radii[1], v.co.z * radii[2]))
        if deform_fn is not None:
            p = deform_fn(p, v.co.copy())
        v.co = p
    obj = mesh_obj(name, bm)
    obj.location = center
    obj.rotation_euler = rot
    return obj


def tube_bmesh(bm, points, radii, segs=12, caps=True):
    """Lofted round tube along points into an existing bmesh; returns the new verts."""
    rings = []
    n = len(points)
    pts = [Vector(p) for p in points]
    prev_side = None
    new_verts = []
    for i, p in enumerate(pts):
        if i == 0:
            tangent = (pts[1] - p).normalized()
        elif i == n - 1:
            tangent = (p - pts[i - 1]).normalized()
        else:
            tangent = (pts[i + 1] - pts[i - 1]).normalized()
        if prev_side is None:
            up = Vector((0, 0, 1)) if abs(tangent.z) < 0.92 else Vector((1, 0, 0))
            side = tangent.cross(up).normalized()
        else:  # parallel transport keeps the rings from twisting
            side = (prev_side - tangent * prev_side.dot(tangent)).normalized()
        prev_side = side
        binorm = side.cross(tangent).normalized()
        ring = []
        for k in range(segs):
            a = 2.0 * math.pi * k / segs
            v = bm.verts.new(p + (side * math.cos(a) + binorm * math.sin(a)) * radii[i])
            ring.append(v)
            new_verts.append(v)
        rings.append(ring)
    for i in range(n - 1):
        r0, r1 = rings[i], rings[i + 1]
        for k in range(segs):
            kk = (k + 1) % segs
            bm.faces.new((r0[k], r0[kk], r1[kk], r1[k]))
    if caps:
        c0 = bm.verts.new(pts[0] - (pts[1] - pts[0]).normalized() * radii[0] * 0.5)
        c1 = bm.verts.new(pts[-1] + (pts[-1] - pts[-2]).normalized() * max(radii[-1] * 0.5, 1e-5))
        new_verts += [c0, c1]
        for k in range(segs):
            kk = (k + 1) % segs
            bm.faces.new((rings[0][kk], rings[0][k], c0))
            bm.faces.new((rings[-1][k], rings[-1][kk], c1))
    return new_verts


def create_tube(name, points, radii, segs=12):
    bm = bmesh.new()
    tube_bmesh(bm, points, radii, segs)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return mesh_obj(name, bm)


def smooth_path(points, radii, sub=5):
    """Catmull-Rom through the points (and the radii), `sub` steps per span: a loft along a few control points turns into a smooth curve instead of straight bends."""
    pts = [Vector(p) for p in points]
    n = len(pts)
    out_p, out_r = [], []
    for i in range(n - 1):
        p0 = pts[max(i - 1, 0)]
        p1, p2 = pts[i], pts[i + 1]
        p3 = pts[min(i + 2, n - 1)]
        r0, r1, r2, r3 = radii[max(i - 1, 0)], radii[i], radii[i + 1], radii[min(i + 2, n - 1)]
        for k in range(sub):
            t = k / sub
            t2, t3 = t * t, t * t * t
            out_p.append(0.5 * ((2 * p1) + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3))
            out_r.append(max(0.5 * ((2 * r1) + (-r0 + r2) * t + (2 * r0 - 5 * r1 + 4 * r2 - r3) * t2 + (-r0 + 3 * r1 - 3 * r2 + r3) * t3), 0.004))
    out_p.append(pts[-1])
    out_r.append(radii[-1])
    return out_p, out_r


def bezier_pts(p0, p1, p2, p3, n):
    out = []
    for i in range(n):
        t = i / (n - 1)
        a = (1 - t) ** 3
        b = 3 * (1 - t) ** 2 * t
        c = 3 * (1 - t) * t * t
        d = t ** 3
        out.append(p0 * a + p1 * b + p2 * c + p3 * d)
    return out


def join(objs, name):
    bpy.ops.object.select_all(action="DESELECT")
    for o in objs:
        o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]
    bpy.ops.object.join()
    obj = bpy.context.view_layer.objects.active
    obj.name = name
    obj.data.name = name
    return obj


# ---------------------------------------------------------------------------------------------
# 1. Body sculpt: chunky Lou from primitives, voxel remeshed into one skin
# ---------------------------------------------------------------------------------------------
def build_body_parts():
    parts = []
    E = create_ellipsoid

    def torso_deform(p, u):
        mid = max(0.0, 1.0 - u.y * u.y)
        ws = 0.95 + 0.045 * max(u.y, 0.0) + 0.03 * mid         # 12-22: from the chase camera a wider rump read as a ball, far wider than his head
        if u.z < 0:
            ws *= 1.0 + 0.12 * mid * (-u.z)          # pear-shaped belly
        p.x *= ws
        if u.z > 0:
            p.z += 0.020 * mid * u.z
        else:
            p.z -= 0.036 * mid * (-u.z) ** 1.3       # belly sag
        return p

    parts.append(E("Torso", (0.0, 0.03, 0.300), (0.150, 0.262, 0.136), 36, 24, deform_fn=torso_deform))
    parts.append(E("Chest", (0.0, -0.180, 0.290), (0.134, 0.138, 0.130), 28, 20))   # 12-10 (L3): a deeper, broader chest (was 0.128 / 0.136 / 0.135)
    parts.append(E("BellyPouch", (0.0, 0.090, 0.180), (0.120, 0.176, 0.068), 28, 18))  # low pouch between the hind legs
    parts.append(E("NeckBase", (0.0, -0.205, 0.360), (0.098, 0.100, 0.088), 20, 14))  # fills the step between the neck and the shoulders
    for s in (1, -1):
        # the shoulder blade: one tall mass from the withers down over the top of the front leg, so the leg grows out of the body (no ledge)
        parts.append(E(f"Shoulder_{s}", (0.076 * s, -0.150, 0.300), (0.064, 0.096, 0.104), 22, 16))
        parts.append(E(f"Haunch_{s}", (0.064 * s, 0.170, 0.274), (0.085, 0.120, 0.122), 24, 18))
        # 12-22: the thigh runs down and forward to the knee and the hock stands out behind, so from behind a hind leg is a leg, not a peg under a ball
        parts.append(E(f"Haunch_Thigh_{s}", (0.080 * s, 0.156, 0.214), (0.054, 0.072, 0.092), 18, 14, rot=(math.radians(-22), 0, 0)))
        parts.append(E(f"Elbow_Hock_{s}", (HIND_X * s, 0.226, 0.104), (0.033, 0.038, 0.044), 14, 10))
        parts.append(E(f"Elbow_{s}", (0.090 * s, -0.140, 0.205), (0.036, 0.038, 0.044), 14, 10))
    # 12-22: one rounded croup across both haunches (they met in a cleft, two balls with a pale patch between)
    parts.append(E("Haunch_Mid", (0.0, 0.180, 0.318), (0.080, 0.114, 0.106), 24, 18))
    parts.append(create_tube("Neck", NECK_PTS, NECK_RAD, segs=20))

    def head_deform(p, u):
        # 12-22: widest at the cheekbones beside the eyes and narrowing below (it was a balloon, widest low at the jowls)
        p.x *= 1.0 + 0.028 * math.exp(-((u.z + 0.05) / 0.36) ** 2)
        p.x *= 1.0 - 0.17 * smooth01(0.30, 0.90, -u.z)
        p.x *= 1.0 - 0.07 * smooth01(0.25, 0.45, u.z)
        p.z -= 0.011 * smooth01(0.30, 1.0, u.z)          # a flatter crown
        p.y *= 1.0 - 0.17 * smooth01(0.10, 0.90, u.y)    # the back of the skull brought in (it was a ball behind a small face)
        if u.y < -0.55:
            p.y *= 0.975
        return p

    parts.append(E("Head", HEAD_C, (0.122, 0.113, 0.105), 32, 22, deform_fn=head_deform))  # a small head for his body
    for s in (1, -1):
        parts.append(E(f"Cheekbone_{s}", (0.080 * s, -0.305, 0.532), (0.042, 0.036, 0.024), 16, 12, rot=(0, 0, math.radians(-22 * s))))
        parts.append(E(f"Jowl_{s}", (0.072 * s, -0.280, 0.507), (0.044, 0.054, 0.036), 18, 12,
                       rot=(0, math.radians(-15 * s), math.radians(-20 * s))))
        # 12-10 (L3): the cheek tufts were three thin spikes that stuck out behind the jaw like thorns (Jarret circled them as a bump at the scruff); now one soft ruff
        # that sweeps back along the jaw and stays inside the head's outline
        parts.append(E(f"CheekRuff_{s}", (0.080 * s, -0.248, 0.503), (0.028, 0.048, 0.034), 16, 12,
                       rot=(0, math.radians(8 * s), math.radians(-14 * s))))
        # 12-22: the ruff runs on down into the neck in one line (his head pinched in above the collar)
        parts.append(E(f"NeckRuff_{s}", (0.056 * s, -0.240, 0.478), (0.032, 0.046, 0.036), 16, 12, rot=(0, math.radians(18 * s), 0)))
        # an even surface at the inner corner of the eye (beside the narrow bridge it was a hole)
        parts.append(E(f"InnerCorner_{s}", (0.024 * s, -0.350, 0.546), (0.016, 0.018, 0.020), 14, 10))
        # and the muzzle runs out into the cheek without a step
        parts.append(E(f"MuzzleBlend_{s}", (0.046 * s, -0.336, 0.495), (0.024, 0.032, 0.025), 16, 12, rot=(0, 0, math.radians(-28 * s))))
        parts.append(E(f"Brow_{s}", (0.050 * s, -0.337, 0.589), (0.029, 0.020, 0.012), 14, 10,
                       rot=(0, math.radians(10 * s), math.radians(-16 * s))))
        parts.append(E(f"WhiskerPad_{s}", PAD_C[s], PAD_R, 20, 14, rot=pad_rot(s).to_euler()))
        # fur mound over each eyeball; the almond-shaped lid opening is cut out of it later
        parts.append(E(f"EyeMound_{s}", EYE_C[s], (EYE_R + 0.0040, EYE_R + 0.0040, EYE_R + 0.0035), 24, 16))
        # the muzzle's flanks: fill the gap between the cheek and the pad so the face runs in a straight wedge
        parts.append(E(f"MuzzleSide_{s}", (0.034 * s, -0.350, 0.500), (0.027, 0.032, 0.028), 16, 12,
                       rot=(0, 0, math.radians(-24 * s))))
    # a straight nose bridge sloping from between the eyes down to the leather (Lou's long tan bridge)
    parts.append(create_tube("NoseBridge", BRIDGE_PTS, BRIDGE_RAD, segs=16))
    parts.append(E("NoseBase", NOSE_C + Vector((0.0, 0.012, -0.001)), (0.017, 0.016, 0.0135), 14, 10))
    parts.append(E("Upperlip", MOUTH_TOP + Vector((0.0, 0.014, 0.0)), (0.016, 0.016, 0.011), 14, 10))
    parts.append(E("Chin", CHIN_C, CHIN_R, 16, 12))
    # chest ruff tufts
    for k, x in enumerate((-0.035, 0.0, 0.035)):
        base = Vector((x, -0.292, 0.262))
        d = Vector((x * 2.0, -0.35, -1.0)).normalized()
        parts.append(create_tube(f"ChestTuft_{k}", [base, base + d * 0.016, base + d * 0.03],
                                 [0.016, 0.009, 0.0015], segs=10))

    for key, g in LEG_GEO.items():
        s = g["side"]
        if g["front"]:
            pts = [g["top"], g["mid"], g["low"], Vector((g["top"].x, -0.204, 0.027))]
            rad = [0.064, 0.049, 0.038, 0.038]
        else:
            pts = [g["top"], g["mid"], g["low"], Vector((g["paw"].x, 0.190, 0.027))]
            rad = [0.080, 0.056, 0.033, 0.034]     # 12-22: slimmer at the knee and below the hock (was 0.086 / 0.061 / 0.040 / 0.039): the knees stood out as points
        parts.append(create_tube(f"Leg_{key}", pts, rad, segs=16))
        # 12-10 (L2b): a smaller paw block and four toe lobes set further forward (PAW_TOE_Y) and spread (PAW_TOE_DX): the lobes stand out of the
        # paw's outline instead of melting into it in the remesh, so the front of each paw reads as toes
        parts.append(E(f"Paw_{key}", g["paw"], (0.039, 0.044, 0.023), 16, 12))
        toe_y = PAW_TOE_Y_FRONT if g["front"] else PAW_TOE_Y_HIND
        for i, dx in enumerate(PAW_TOE_DX):
            outer = abs(dx) > 0.02
            parts.append(E(f"Toe_{key}_{i}", (g["paw"].x + dx, toe_y + (0.007 if outer else 0.0), 0.0160),
                           (0.0100, 0.0150, 0.0125), 12, 8))
    # 12-10 (L3): the tail is a smooth curve with a rounded tip (the bones and weights still use the seven TAIL_PTS)
    tp, tr = smooth_path(TAIL_PTS, TAIL_RAD, sub=5)
    tip_dir = (tp[-1] - tp[-2]).normalized()
    tp += [tp[-1] + tip_dir * 0.012, tp[-1] + tip_dir * 0.022]
    tr += [TAIL_RAD[-1] * 0.82, TAIL_RAD[-1] * 0.48]
    parts.append(create_tube("Tail", tp, tr, segs=16))
    return parts


def create_ear(name, s):
    """Thin cupped ear shell (crescent cross-section), not remeshed so the rim stays crisp.

    Returns (object, world matrix of the ear frame)."""
    NR, NA = 13, 8
    # 12-02 (L5): broader at the base and a little shorter (was H 0.140, W 0.051): the tall narrow "elf" ears become the
    # wide, rounded-tip cat ears of the photos
    # 12-10 (L1): smaller and rounder (the photos' ears are about a third smaller than the "bat" ears of the 12-02 build)
    H, W, D = 0.118, 0.057, 0.027
    bm = bmesh.new()
    rings = []
    inner = {}
    for k in range(NR):
        t = k / (NR - 1) * 0.965
        w = W * (1.0 - t) ** 0.52 * (1.0 + 0.12 * math.sin(math.pi * t))
        d = D * (1.0 - t) ** 0.85 + 0.0015
        c = d * 0.80 * (1.0 - smooth01(0.70, 0.97, t))
        yc = 0.014 * t * t
        z = H * t
        ring = []
        for j in range(NA + 1):  # back arc
            a = math.pi * j / NA
            v = bm.verts.new((w * math.cos(a) * s, yc + d * math.sin(a), z))
            inner[v] = 0.35 if j in (0, NA) else 0.0
            ring.append(v)
        for j in range(NA - 1, 0, -1):  # concave front arc
            a = math.pi * j / NA
            v = bm.verts.new((w * math.cos(a) * s, yc + c * math.sin(a), z))
            inner[v] = 1.0 * smooth01(0.0, 0.06, t)
            ring.append(v)
        rings.append(ring)
    m = len(rings[0])
    for k in range(NR - 1):
        for j in range(m):
            jj = (j + 1) % m
            bm.faces.new((rings[k][j], rings[k][jj], rings[k + 1][jj], rings[k + 1][j]))
    tip = bm.verts.new((0.0, 0.014, H))
    inner[tip] = 0.3
    base = bm.verts.new((0.0, 0.006, -0.008))
    inner[base] = 0.0
    for j in range(m):
        jj = (j + 1) % m
        bm.faces.new((rings[-1][j], rings[-1][jj], tip))
        bm.faces.new((rings[0][jj], rings[0][j], base))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name)
    bm.verts.index_update()
    vals = [0.0] * len(bm.verts)
    for v, val in inner.items():
        vals[v.index] = val
    bm.to_mesh(me)
    bm.free()
    attr = me.color_attributes.new("Mask", "FLOAT_COLOR", "POINT")
    for i, val in enumerate(vals):
        attr.data[i].color = (val, 1.0, 0.0, 1.0)
    obj = bpy.data.objects.new(name, me)
    link(obj)
    sub = obj.modifiers.new("Sub", "SUBSURF")
    sub.levels = 1
    apply_mod(obj, sub)
    set_smooth(obj)
    loc = Vector((0.061 * s, -0.233, 0.599))      # 12-02: 6 mm inboard, the base is 11 mm wider
    rot = Euler((math.radians(-8), math.radians(15 * s), math.radians(18 * s)))
    mw = Matrix.Translation(loc) @ rot.to_matrix().to_4x4()
    obj.data.transform(mw)
    obj.data.update()
    return obj, mw


def _paw_preview(body, out_dir):
    """LOU_PAW_PREVIEW=<dir>: render the four paws of the decimated body in the workbench (a few seconds) and stop, so the toes can be judged without a full build."""
    scn = bpy.context.scene
    scn.render.engine = "BLENDER_WORKBENCH"
    scn.display.shading.light = "STUDIO"
    scn.display.shading.color_type = "OBJECT"
    body.color = (0.82, 0.74, 0.62, 1.0)
    pads = build_paw_pads(body)
    pads.color = (0.03, 0.03, 0.03, 1.0)
    scn.render.resolution_x, scn.render.resolution_y = 640, 480
    cam_data = bpy.data.cameras.new("pv")
    cam_data.lens = 70
    cam = bpy.data.objects.new("pv", cam_data)
    scn.collection.objects.link(cam)
    scn.camera = cam
    for key in ("FL", "BL"):
        g = LEG_GEO[key]
        tgt = Vector((g["paw"].x, (PAW_TOE_Y_FRONT if g["front"] else PAW_TOE_Y_HIND) + 0.012, 0.014))
        sx = 1.0 if key.endswith("L") else -1.0
        for name, off in (("top", (0.0, -0.05, 0.42)), ("front", (0.0, -0.40, 0.10)), ("front34", (0.22 * sx, -0.30, 0.18)), ("side", (0.40 * sx, 0.0, 0.08)), ("under", (0.0, -0.06, -0.34)), ("under34", (0.18 * sx, -0.18, -0.28))):
            cam.location = tgt + Vector(off)
            cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
            scn.render.filepath = os.path.join(out_dir, f"pv-{key}-{name}.png")
            bpy.ops.render.render(write_still=True)
    log("paw preview written", out_dir)


def _body_preview(body, out_dir):
    """LOU_BODY_PREVIEW=<dir>: render the body and head (ears on, no eyes, collar or paws pads) in the workbench from nine fixed views and stop, so the shape can be judged without a full build."""
    scn = bpy.context.scene
    scn.render.engine = "BLENDER_WORKBENCH"
    scn.display.shading.light = "STUDIO"
    scn.display.shading.color_type = "SINGLE"
    scn.display.shading.single_color = (0.80, 0.72, 0.60)
    scn.render.resolution_x, scn.render.resolution_y = 640, 480
    cam_data = bpy.data.cameras.new("bv")
    cam = bpy.data.objects.new("bv", cam_data)
    scn.collection.objects.link(cam)
    scn.camera = cam
    bc = Vector((0.0, 0.0, 0.29))
    hc = HEAD_C + Vector((0.0, -0.02, 0.0))
    views = {
        "side": (bc, Vector((1.70, 0.0, 0.0)), 50),
        "front": (bc, Vector((0.0, -1.70, 0.05)), 50),
        "rear": (bc, Vector((0.0, 1.70, 0.05)), 50),
        "q34": (bc, Vector((1.15, -1.15, 0.30)), 50),
        "q34r": (bc, Vector((1.15, 1.15, 0.30)), 50),
        "top": (bc, Vector((0.0, -0.001, 1.9)), 50),
        "headFront": (hc, Vector((0.0, -0.80, 0.0)), 85),
        "head34": (hc, Vector((0.42, -0.58, 0.05)), 85),
        "headSide": (hc, Vector((0.80, 0.0, 0.0)), 85),
    }
    only = os.environ.get("LOU_BODY_VIEWS")
    for name, (tgt, off, lens) in views.items():
        if only and name not in only.split(","):
            continue
        cam_data.lens = lens
        cam.location = tgt + off
        cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
        scn.render.filepath = os.path.join(out_dir, f"bv-{name}.png")
        bpy.ops.render.render(write_still=True)
    log("body preview written", out_dir)


def _anim_preview(body, arm, out_dir):
    """LOU_ANIM_PREVIEW=<dir>: render frames of the authored clips on the bare skinned body (no fur, face or collar) in the workbench over a floor."""
    scn = bpy.context.scene
    scn.render.engine = "BLENDER_WORKBENCH"
    scn.display.shading.light = "STUDIO"
    scn.display.shading.color_type = "OBJECT"
    scn.display.shading.show_cavity = True
    scn.render.resolution_x, scn.render.resolution_y = 560, 420
    body.color = (0.82, 0.70, 0.52, 1.0)
    bpy.ops.mesh.primitive_plane_add(size=6.0, location=(0.0, 0.0, 0.0))
    floor = bpy.context.active_object
    floor.color = (0.30, 0.31, 0.36, 1.0)
    cam_data = bpy.data.cameras.new("av")
    cam = bpy.data.objects.new("av", cam_data)
    scn.collection.objects.link(cam)
    scn.camera = cam
    cam_data.lens = 38
    tgt = Vector((0.0, 0.0, 0.17))
    views = {"side": Vector((1.30, 0.0, 0.10)), "q34": Vector((0.95, -1.05, 0.55)), "front": Vector((0.0, -1.35, 0.14)),
             "top": Vector((0.0, -0.001, 1.50)), "rear": Vector((0.0, 1.35, 0.14)), "q34r": Vector((0.95, 1.05, 0.55)),
             "q34l": Vector((-0.95, -1.05, 0.55))}
    want = os.environ.get("LOU_ANIM_VIEWS", "side,q34,top").split(",")
    n = int(os.environ.get("LOU_ANIM_N", "8"))
    for tr in arm.animation_data.nla_tracks:
        clip = tr.name
        solo_track(arm, clip)
        st = tr.strips[0]
        f0, f1 = st.frame_start, st.frame_end
        for i in range(n):
            frac = i / n
            if os.environ.get("LOU_ANIM_RANGE"):
                ra, rb = [float(x) for x in os.environ["LOU_ANIM_RANGE"].split(",")]
                frac = ra + (rb - ra) * i / max(1, n - 1)
            frame = f0 + (f1 - f0) * frac
            scn.frame_set(int(math.floor(frame)), subframe=frame - math.floor(frame))
            bpy.context.view_layer.update()
            for v in want:
                cam.location = tgt + views[v]
                cam.rotation_euler = (tgt - cam.location).to_track_quat("-Z", "Y").to_euler()
                scn.render.filepath = os.path.join(out_dir, f"av-{clip}-{v}-{i}.png")
                bpy.ops.render.render(write_still=True)
        log("anim preview", clip)
    log("anim preview written", out_dir)


def carve_toes(body):
    """12-10 (L2b): the voxel remesh and smoothing round the four toe lobes of every paw into one stump. Cut a short groove between
    neighbouring toes (three per paw, running back from the tip of the paw) so each paw reads as four toes. Done on the remeshed skin so the
    grooves are as sharp as the voxels allow; the decimation then spares the paws (PawKeep) so they survive."""
    bm = bmesh.new()
    bm.from_mesh(body.data)
    bm.normal_update()
    sig, depth = 0.0030, 0.0034
    moves = {}
    for key, g in LEG_GEO.items():
        px = g["paw"].x
        toe_y = PAW_TOE_Y_FRONT if g["front"] else PAW_TOE_Y_HIND
        grooves = [(px + (PAW_TOE_DX[i] + PAW_TOE_DX[i + 1]) / 2.0, toe_y + (0.0035 if i != 1 else 0.0)) for i in range(3)]
        for v in bm.verts:
            if not (0.003 < v.co.z < 0.040) or abs(v.co.x - px) > 0.05 or abs(v.co.y - toe_y) > 0.05:
                continue
            for gx, gy in grooves:
                w = math.exp(-((v.co.x - gx) / sig) ** 2)
                if w < 0.02:
                    continue
                ramp = 1.0 - smooth01(gy - 0.002, gy + 0.008, v.co.y)  # full toward the toe tips, gone 8 mm behind them
                up = smooth01(0.040, 0.028, v.co.z)                      # gone above the toes
                dn = smooth01(0.003, 0.009, v.co.z)                      # leave the sole alone
                d = depth * w * ramp * up * dn
                if d > 1e-5:
                    moves[v] = moves.get(v, Vector((0.0, 0.0, 0.0))) - v.normal * d
    for v, m in moves.items():
        v.co += m
    bm.to_mesh(body.data)
    bm.free()
    log("toes carved", len(moves))


BIG_FORMS = ("Torso", "Chest", "BellyPouch", "NeckBase", "Shoulder_", "Haunch_", "Elbow_", "Neck", "Leg_")


def blend_big_forms(parts):
    """12-10 (L3): the large forms (torso, chest, shoulders, haunches, belly, neck, legs) are fused and smoothed hard at a coarse resolution first, so the creases where the
    ellipsoids meet melt into one body (a shoulder that runs into the leg, a thigh into the flank). The fine parts (head, face, paws, toes, tail) are added after and keep their detail."""
    big = [o for o in parts if o.name.startswith(BIG_FORMS)]
    fine = [o for o in parts if not o.name.startswith(BIG_FORMS)]
    blob = join(big, "BigForms")
    activate(blob)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    rem = blob.modifiers.new("BigRemesh", "REMESH")
    rem.mode = "VOXEL"
    rem.voxel_size = 0.0060
    apply_mod(blob, rem)
    lap = blob.modifiers.new("BigLap", "LAPLACIANSMOOTH")
    lap.lambda_factor = 1.0
    lap.iterations = 40
    lap.use_volume_preserve = True
    lap.use_normalized = True
    apply_mod(blob, lap)
    log("big forms fused and smoothed", len(blob.data.polygons))
    return [blob] + fine


def build_body():
    parts = build_body_parts()
    parts = blend_big_forms(parts)
    body = join(parts, "CatBody")
    activate(body)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    log("body parts joined", len(body.data.polygons))

    rem = body.modifiers.new("Remesh", "REMESH")
    rem.mode = "VOXEL"
    rem.voxel_size = 0.0042
    apply_mod(body, rem)
    lap = body.modifiers.new("Lap", "LAPLACIANSMOOTH")
    lap.lambda_factor = 0.9
    lap.iterations = 6
    lap.use_volume_preserve = True
    lap.use_normalized = True
    apply_mod(body, lap)
    sm = body.modifiers.new("Smooth", "SMOOTH")
    sm.factor = 0.5
    sm.iterations = 2
    apply_mod(body, sm)
    log("remeshed", len(body.data.polygons))
    carve_toes(body)

    # cut the almond-shaped lid openings out of the eye mounds: only the opening between the lid
    # edges (plus a few degrees so the dark lid rims show) is removed, the lids stay under the fur
    bm = bmesh.new()
    for s in (1, -1):
        n_up, b_up, n_lo, b_lo = lid_axes(s)
        fwd_e, u_e, up_e = eye_frame(s)
        res = bmesh.ops.create_uvsphere(bm, u_segments=128, v_segments=96, radius=1.0)
        for v in res["verts"]:
            d = v.co.normalized()
            f = smooth01(b_up - math.radians(4.5), b_up - math.radians(1.0), d.angle(n_up)) *                 smooth01(b_lo - math.radians(4.5), b_lo - math.radians(1.0), d.angle(n_lo))
            # 12-10 (lid wedge): the two lid circles only meet behind the eye, so the opening used to run out sideways until the
            # cutter sphere grazed the skin, leaving long thin wings at the eye corners (the one over Lou's left eye showed the dark
            # pocket wall as a wedge). The opening now closes in a smooth funnel at LID_OPEN_DEG each side of the eye's forward axis.
            lat = abs(math.atan2(d.dot(u_e), d.dot(fwd_e))) if d.dot(fwd_e) > -0.2 else math.pi
            f *= 1.0 - smooth01(math.radians(LID_OPEN_DEG), math.radians(LID_OPEN_DEG + LID_OPEN_RAMP), lat)
            r = (EYE_R - 0.004) + 0.016 * f
            v.co = EYE_C[s] + d * r
    cutter = mesh_obj("Sockets", bm)
    bo = body.modifiers.new("Sockets", "BOOLEAN")
    bo.operation = "DIFFERENCE"
    bo.object = cutter
    bo.solver = "EXACT"
    apply_mod(body, bo)
    bpy.data.objects.remove(cutter)
    log("eye openings cut", len(body.data.polygons))

    # 12-10 (L2b): a few more triangles (30,000 -> 31,500) and the decimation spares the paws (a vertex group within 8 cm of each paw, below 6.5 cm, is kept), so
    # the toe lobes keep their shape instead of being collapsed into the paw
    target_tris = 15750 if FAST else 31500
    keep = body.vertex_groups.new(name="PawKeep")
    paw_xy = [Vector((g["paw"].x, g["paw"].y, 0.0)) for g in LEG_GEO.values()]
    for v in body.data.vertices:
        if v.co.z < 0.065 and min((Vector((v.co.x, v.co.y, 0.0)) - c).length for c in paw_xy) < 0.08:
            keep.add([v.index], 1.0, "REPLACE")
    dec = body.modifiers.new("Dec", "DECIMATE")
    dec.decimate_type = "COLLAPSE"
    dec.ratio = min(1.0, target_tris / (2.0 * len(body.data.polygons)))
    dec.use_collapse_triangulate = True
    dec.vertex_group = "PawKeep"
    dec.invert_vertex_group = True  # the group marks what to keep: everything else is collapsed
    apply_mod(body, dec)
    if "PawKeep" in body.vertex_groups:  # the apply may already have dropped it
        body.vertex_groups.remove(body.vertex_groups["PawKeep"])
    bm = bmesh.new()
    bm.from_mesh(body.data)
    bmesh.ops.triangulate(bm, faces=bm.faces)
    bm.to_mesh(body.data)
    bm.free()
    set_smooth(body)
    attr = body.data.color_attributes.new("Mask", "FLOAT_COLOR", "POINT")
    for d in attr.data:
        d.color = (0.0, 0.0, 0.0, 1.0)
    log("decimated", len(body.data.polygons))
    if os.environ.get("LOU_PAW_PREVIEW"):
        _paw_preview(body, os.environ["LOU_PAW_PREVIEW"])
        raise SystemExit

    ears = {}
    ear_objs = []
    for s in (1, -1):
        eo, mw = create_ear("Ear_" + ("L" if s > 0 else "R"), s)
        bm = bmesh.new()
        bm.from_mesh(eo.data)
        bmesh.ops.triangulate(bm, faces=bm.faces)
        bm.to_mesh(eo.data)
        bm.free()
        ears[s] = mw
        ear_objs.append(eo)
    body = join([body] + ear_objs, "CatBody")
    set_smooth(body)
    log("body + ears", len(body.data.polygons), "tris")
    if os.environ.get("LOU_BODY_PREVIEW"):
        _body_preview(body, os.environ["LOU_BODY_PREVIEW"])
        raise SystemExit
    return body, ears


def unwrap_body(body):
    activate(body)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.003)
    bpy.ops.uv.seams_from_islands()
    bpy.ops.uv.unwrap(method="ANGLE_BASED", margin=0.004)
    bpy.ops.object.mode_set(mode="OBJECT")

    # give the face more texels: scale UV islands that sit on the head before packing
    me = body.data
    bm = bmesh.new()
    bm.from_mesh(me)
    uvl = bm.loops.layers.uv.active
    bm.faces.ensure_lookup_table()
    seen = set()
    for f in bm.faces:
        if f.index in seen:
            continue
        stack = [f]
        island = []
        seen.add(f.index)
        while stack:
            g = stack.pop()
            island.append(g)
            for e in g.edges:
                if e.seam:
                    continue
                for h in e.link_faces:
                    if h.index not in seen:
                        seen.add(h.index)
                        stack.append(h)
        head_n = 0
        for g in island:
            c = g.calc_center_median()
            if (c - HEAD_C).length < 0.17 and c.z > 0.44:
                head_n += 1
        if head_n > 0.5 * len(island):
            k = 1.55
            uvs = [l[uvl].uv for g in island for l in g.loops]
            cu = sum((u.x for u in uvs)) / len(uvs)
            cv = sum((u.y for u in uvs)) / len(uvs)
            for g in island:
                for l in g.loops:
                    uv = l[uvl].uv
                    l[uvl].uv = ((uv.x - cu) * k + cu, (uv.y - cv) * k + cv)
    bm.to_mesh(me)
    bm.free()

    activate(body)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.pack_islands(rotate=True, margin_method="FRACTION", margin=0.0045, shape_method="CONCAVE")
    bpy.ops.object.mode_set(mode="OBJECT")
    log("uv done")


# ---------------------------------------------------------------------------------------------
# 2. Texture pipeline: bake position/normal/AO/mask per texel, paint Lou in numpy
# ---------------------------------------------------------------------------------------------
_GRAD = np.array([[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0], [1, 0, 1], [-1, 0, 1], [1, 0, -1], [-1, 0, -1],
                  [0, 1, 1], [0, -1, 1], [0, 1, -1], [0, -1, -1], [1, 1, 0], [-1, 1, 0], [0, -1, 1], [0, -1, -1]],
                 np.float32)


def _hash3(ix, iy, iz, seed):
    h = (ix.astype(np.uint32) * np.uint32(0x8DA6B343)) ^ (iy.astype(np.uint32) * np.uint32(0xD8163841)) \
        ^ (iz.astype(np.uint32) * np.uint32(0xCB1AB31F)) ^ np.uint32((seed * 0x9E3779B1 + 0x632BE5AB) & 0xFFFFFFFF)
    h ^= h >> np.uint32(15)
    h *= np.uint32(0x2C1B3C6D)
    h ^= h >> np.uint32(12)
    h *= np.uint32(0x297A2D39)
    h ^= h >> np.uint32(15)
    return h


def perlin(p, seed=0):
    p = p.astype(np.float32)
    fl = np.floor(p)
    i = fl.astype(np.int64)
    f = p - fl
    u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0)
    res = np.zeros(len(p), np.float32)
    for dx in (0, 1):
        wx = u[:, 0] if dx else 1.0 - u[:, 0]
        for dy in (0, 1):
            wy = u[:, 1] if dy else 1.0 - u[:, 1]
            for dz in (0, 1):
                wz = u[:, 2] if dz else 1.0 - u[:, 2]
                h = _hash3(i[:, 0] + dx, i[:, 1] + dy, i[:, 2] + dz, seed) & np.uint32(15)
                g = _GRAD[h]
                d = g[:, 0] * (f[:, 0] - dx) + g[:, 1] * (f[:, 1] - dy) + g[:, 2] * (f[:, 2] - dz)
                res += wx * wy * wz * d
    return res


def fbm(p, octaves=3, seed=0, gain=0.5):
    s = np.zeros(len(p), np.float32)
    a = 1.0
    norm = 0.0
    for o in range(octaves):
        s += a * perlin(p * (2.0 ** o) + np.float32(o * 17.31), seed + o * 101)
        norm += a
        a *= gain
    return s / norm


def sstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3.0 - 2.0 * t)


def seg_dist(P, a, b):
    a = np.asarray(a, np.float32)
    b = np.asarray(b, np.float32)
    ab = b - a
    t = np.clip(((P - a) @ ab) / float(ab @ ab), 0.0, 1.0)
    q = a + t[:, None] * ab
    return np.linalg.norm(P - q, axis=1), t


def poly_dist(P, pts, radii=None):
    """Distance to a polyline (minus radius), arc length at the closest point, segment direction."""
    pts = [np.asarray(p, np.float32) for p in pts]
    best = np.full(len(P), 1e9, np.float32)
    arc = np.zeros(len(P), np.float32)
    dirs = np.zeros((len(P), 3), np.float32)
    acc = 0.0
    for i in range(len(pts) - 1):
        d, t = seg_dist(P, pts[i], pts[i + 1])
        L = float(np.linalg.norm(pts[i + 1] - pts[i]))
        if radii is not None:
            d = d - (radii[i] + (radii[i + 1] - radii[i]) * t)
        m = d < best
        best[m] = d[m]
        arc[m] = acc + t[m] * L
        dirs[m] = (pts[i + 1] - pts[i]) / max(L, 1e-9)
        acc += L
    return best, arc, dirs, acc


def lerp(a, b, t):
    a = np.asarray(a, np.float32)
    b = np.asarray(b, np.float32)
    t = np.asarray(t, np.float32)
    if t.ndim == 1 and (a.ndim == 2 or b.ndim == 2 or (a.ndim == 1 and a.shape[0] == 3 and t.shape[0] != 3)
                        or (b.ndim == 1 and b.shape[0] == 3 and t.shape[0] != 3)):
        t = t[:, None]
    return a + (b - a) * t


def col(hexstr):
    h = hexstr.lstrip("#")
    return np.array([int(h[i:i + 2], 16) / 255.0 for i in (0, 2, 4)], np.float32)


def whisker_roots():
    """Whisker-pad dot positions (rows x columns) per side; also used to grow the whiskers."""
    roots = {1: [], -1: []}
    for s in (1, -1):
        for row, el in enumerate((24.0, 9.0, -6.0, -21.0)):
            for colm, az in enumerate((24.0, 38.0, 52.0, 66.0)):
                az2 = math.radians(az + (5.0 if row % 2 else 0.0))
                el2 = math.radians(el)
                p = PAD_C[s] + pad_rot(s) @ Vector((PAD_R.x * math.sin(az2) * math.cos(el2) * s,
                                                    -PAD_R.y * math.cos(az2) * math.cos(el2),
                                                    PAD_R.z * math.sin(el2)))
                roots[s].append((row, colm, p))
    return roots


MOUTH_LINES = []    # the mouth polylines snapped onto the skin (snap_face fills it; paint_lou draws them)


def mouth_polylines():
    lines = [[MOUTH_TOP, Vector(MOUTH_PTS[0])]]
    for s in (1, -1):
        lines.append([Vector((x * s, y, z)) for x, y, z in MOUTH_PTS])
    return lines


def snap_face(body, roots):
    """Move each whisker root and the mouth line onto the remeshed skin: the dots and the line are painted
    within ~2 mm of these points, and the voxel remesh + smoothing moves the skin off the primitives."""
    me = body.data
    bvh = BVHTree.FromPolygons([v.co for v in me.vertices], [list(p.vertices) for p in me.polygons])
    MOUTH_LINES.clear()
    for line in mouth_polylines():
        dense = []
        for a, b in zip(line, line[1:]):
            for k in range(6):
                dense.append(bvh.find_nearest(a.lerp(b, k / 6.0))[0])
        dense.append(bvh.find_nearest(line[-1])[0])
        MOUTH_LINES.append([tuple(p) for p in dense])
    return {s: [(row, colm, bvh.find_nearest(p)[0]) for row, colm, p in lst] for s, lst in roots.items()}


def _cell_rand(h, shift):
    return ((h >> np.uint32(shift)) & np.uint32(0xFF)).astype(np.float32) / 255.0


def tabby_spots(cu, cv, per_u, per_v, side_i, seed, ru0, ru1, elong, keep, size, rough):
    """Broken-mackerel spots: one jittered blob per (stripe, row) cell of a frame that follows the coat (cu runs along
    the body in stripe periods, cv round it in rows), so the spots line up in loose vertical rows like Lou's.
    Returns 0..1 coverage."""
    out = np.zeros(len(cu), np.float32)
    iu0 = np.round(cu).astype(np.int64)
    iv0 = np.floor(cv).astype(np.int64)
    for du in (-1, 0, 1):
        for dv in (-1, 0, 1):
            iu = iu0 + du
            iv = iv0 + dv
            h = _hash3(iu, iv, side_i, seed)
            fu = iu + 0.46 * (_cell_rand(h, 0) - 0.5)
            fv = iv + 0.5 + 0.72 * (_cell_rand(h, 8) - 0.5)
            ru = (ru0 + (ru1 - ru0) * _cell_rand(h, 16)) * size
            rv = ru * (1.0 + elong * _cell_rand(h, 24))
            d = np.sqrt(((cu - fu) * per_u / ru) ** 2 + ((cv - fv) * per_v / rv) ** 2) + rough
            h2 = _hash3(iu, iv, side_i, seed + 31)
            on = _cell_rand(h2, 4) < keep
            depth = 0.72 + 0.28 * _cell_rand(h2, 16)
            out = np.maximum(out, (1.0 - sstep(0.58, 1.14, d)) * on * depth)     # 12-02: softer, smudgier edges (was 0.70-1.10)
    return out


def paint_lou(P, N, AO, M, roots, coat="lou"):
    """Return (albedo sRGB (n,3), height (n,), lid colour) for texel positions P / normals N.

    coat="lou" is the default coat (12-10, from the photos: a grey-olive brown agouti, warm tan only round the eyes and
    on the flanks). coat="classic" is the coat the game shipped until then (warm golden brown), painted by the same code
    on the same mesh and UV layout, written out as models/lou_coat_classic.webp and shown with `?coat=classic`.

    Lou's coat from Jarret's photos: warm brown-gold with salt-and-pepper ticking, a greyer head, spotted (broken
    mackerel) flanks over a darker spine, a big white belly patch between the hind legs, barred legs with dark
    brown-black backs to the hind feet, a thick ringed tail with a dark tip. Face: a forehead M of four bold dark
    bars, tan round the eyes and down the nose bridge, a dark liner and a "mascara" line from each outer corner,
    tan-grey whisker pads with rows of dark dots, a white muzzle, upper lip and chin, grey-brown ears with pale insides."""
    n = len(P)
    x, y, z = P[:, 0], P[:, 1], P[:, 2]
    ax = np.abs(x)
    side = np.where(x >= 0, 1.0, -1.0).astype(np.float32)
    side_i = (x >= 0).astype(np.int64)
    ear = M[:, 1] > 0.5
    inner_ear = np.clip(M[:, 0], 0, 1) * ear

    # ---- region weights (soft nearest skeleton part)
    regions = {}
    regions["torso"] = poly_dist(P, [(0, -0.12, 0.30), (0, 0.20, 0.29)], [0.135, 0.140])
    regions["neck"] = poly_dist(P, NECK_PTS[1:3], NECK_RAD[1:3])
    regions["head"] = poly_dist(P, [HEAD_C, HEAD_C + Vector((0, -0.07, -0.03))], [0.106, 0.045])
    regions["tail"] = poly_dist(P, TAIL_PTS, TAIL_RAD)
    for key, g in LEG_GEO.items():
        regions["leg" + key] = poly_dist(P, [g["top"], g["mid"], g["low"], g["paw"]], [0.05, 0.04, 0.034, 0.036])
    names = list(regions.keys())
    D = np.stack([regions[k][0] for k in names], 1)
    dmin = D.min(1, keepdims=True)
    W = np.exp(-(D - dmin) / 0.010)
    W /= W.sum(1, keepdims=True)
    w = {k: W[:, i] for i, k in enumerate(names)}
    w_leg = sum(w[k] for k in names if k.startswith("leg"))
    w_head = w["head"] * (~ear) + ear * 1.0
    w_head = np.clip(w_head, 0, 1)

    # ---- fur flow direction (for strand noise and normals)
    flow = np.zeros((n, 3), np.float32)
    flow += w["torso"][:, None] * np.array([0.0, 1.0, -0.45], np.float32)
    flow += w["neck"][:, None] * np.array([0.0, 0.35, -1.0], np.float32)
    head_flow = np.stack([side * 0.55 * sstep(0.03, 0.09, ax), np.ones(n, np.float32), -0.25 * np.ones(n, np.float32)], 1)
    flow += w["head"][:, None] * head_flow
    flow += w["tail"][:, None] * regions["tail"][2]
    flow += w_leg[:, None] * np.array([0.0, 0.12, -1.0], np.float32)
    flow[ear] = np.array([0.0, 0.1, 1.0], np.float32)
    flow -= (flow * N).sum(1, keepdims=True) * N
    flow /= np.linalg.norm(flow, axis=1, keepdims=True) + 1e-6

    def aniso(scale_across, scale_along, seed, octaves=2):
        along = (P * flow).sum(1, keepdims=True)
        q = P * scale_across + along * flow * (scale_along - scale_across)
        return fbm(q, octaves, seed)

    strand = aniso(520.0, 60.0, 11, 2)                   # individual hair streaks
    clump = aniso(120.0, 28.0, 12, 2)                    # fur clumps
    fine = perlin(P * 1100.0, 13)                        # sub-strand grain
    big = fbm(P * 7.0, 2, 14)                            # large colour variation
    warpA = fbm(P * 9.0, 2, 21)
    warpB = fbm(P * 34.0, 2, 22)
    edge = fbm(P * 85.0, 2, 23)                          # ragged spot and bar edges

    zc = 0.300 + 0.018 * (1.0 - ((y - 0.03) / 0.27) ** 2)
    theta = np.arctan2(ax, z - zc)                      # 0 on the spine, pi under the belly

    # salt-and-pepper ticking: banded hairs, light tips on dark roots (the sub-texel grain stays faint: it only
    # costs download, the shell fur draws the strands up close)
    # (12-02: more ticking, a wider swing between dark-banded and light-tipped hairs; a second, coarser patchy
    # layer so the agouti varies in drifts like a real coat instead of one even speckle)
    patch = fbm(P * 26.0, 2, 24)
    tick = np.clip(0.5 + 1.75 * strand + 0.06 * fine + 0.28 * clump + 0.35 * patch, 0.0, 1.0)

    def lines(phase, hw, soft=0.05):
        dph = np.abs(phase - np.round(phase))
        return 1.0 - sstep(hw - soft, hw + soft, dph)

    # ---- ground: warm brown-gold body, greyer head (and a greyer tail), darker down the spine
    # (toned 11/26 after Jarret's look: greyer warm brown with beige tips, not a yellow "leopard" ground)
    # 12-02 (L1): the coat was a cool silver-grey (#372d23..#c8b797, mean #7f7259) with near-black stripes; the real Lou is
    # a warm brown agouti: gold-brown undercoat (#b8895a) ticked with a dark brown band (#5f4429), mean about #8a6a45.
    # The head and tail run a little cooler and greyer than the body (his face photo is olive-brown), never silver.
    new_coat = coat != "classic"
    if new_coat:
        # 12-10: the photos' coat: dark olive-brown bands (#4a4034) under pale grey-beige tips (#aa9d7e), a little cooler and
        # greyer on the head, neck and tail; the warmth is kept for the tan round the eyes and the flank drift below
        gold = lerp(col("#4a4034"), col("#a99c7e"), tick)
        grey = lerp(col("#443c31"), col("#a0967a"), tick)
    else:
        gold = lerp(col("#694b2e"), col("#b8895a"), tick)
        grey = lerp(col("#5a4630"), col("#b39467"), tick)
    grey_amt = np.clip(0.75 * w_head + 0.35 * w["neck"] + 0.30 * w["tail"], 0.0, 1.0)
    ground = lerp(gold, grey, grey_amt)
    if new_coat:                                        # 12-22: a darker back of the head, to match his back
        ground *= (1.0 - 0.16 * w_head * sstep(0.05, 0.65, N[:, 1]))[:, None]
    back_dark = (1.0 - sstep(0.30, 1.35, theta)) * w["torso"]
    ground *= (1.0 + 0.10 * big - (0.07 if new_coat else 0.18) * back_dark)[:, None]   # 12-22: the back's stripes need a lighter ground to read
    # warm rust/gold drift on the flanks and haunches (the lying photo: a ginger-gold wash between the dark spots)
    rust = np.clip(0.5 + 1.2 * fbm(P * 11.0, 2, 25), 0.0, 1.0) * np.clip(w["torso"] + 0.6 * w_leg, 0.0, 1.0) * sstep(0.2, 1.3, theta)
    ground = lerp(ground, ground * np.array([1.08, 0.98, 0.84], np.float32), (0.36 if new_coat else 0.28) * rust)
    # stripes: dark brown, not black (#2a1c12 at about 75% strength where they are painted: see STRIPE_K below)
    # (12-10: the photos' marks are near-black on the forehead and spots, 85% strength)
    if new_coat:
        stripe_col = lerp(col("#1b1510"), col("#2d241b"), np.clip(tick * 0.8, 0, 1))
        STRIPE_K = 0.85
    else:
        stripe_col = lerp(col("#2a1c12"), col("#3e2b1a"), np.clip(tick * 0.8, 0, 1))
        STRIPE_K = 0.75
    dark = np.zeros(n, np.float32)

    # ---- torso: spotted flanks in loose vertical rows, a dark spine line, cream underside, white belly patch
    per_u, per_v = 0.043, 0.036
    # (12-02 L4: the stripe field is warped much harder with noise, in both directions, so the spots are no longer
    # neat rows of round dots: they drift, elongate and break up like the smudged spots in the lying photo)
    cu = (y + 0.022 * theta ** 1.5 + 0.026 * warpA + 0.010 * warpB) / per_u + np.where(x >= 0, 0.0, 0.5)
    cv = (theta * 0.14 + 0.011 * warpB + 0.007 * warpA) / per_v
    size = 1.04 - 0.46 * sstep(1.2, 2.2, theta)
    spots = tabby_spots(cu, cv, per_u, per_v, side_i, 61, 0.0070, 0.0114, 0.85, 0.82, size, 0.34 * edge + 0.16 * warpB)
    spots *= 1.0 - sstep(2.00, 2.35, theta + 0.10 * warpA)
    spine = (1.0 - sstep(0.13, 0.30, theta + 0.07 * warpA + 0.05 * edge)) * sstep(-0.215, -0.17, y) * sstep(0.30, 0.25, y)
    torso_dark = np.maximum(spots * 0.82, spine * 0.80)
    if new_coat:
        # 12-22: the back is what a player looks at (the chase camera is above and behind him), and spots there read as speckle from 4.5 m. A mackerel
        # tabby's back: a solid spine stripe, a broken line either side of it, then bars that run down the flanks and break up into the spots
        spine = (1.0 - sstep(0.19, 0.30, theta + 0.05 * warpA + 0.03 * edge)) * sstep(-0.215, -0.17, y) * sstep(0.33, 0.29, y)
        side_line = 1.0 - sstep(0.055, 0.105, np.abs(theta - 0.50 + 0.07 * warpA + 0.03 * warpB))
        side_line *= (0.55 + 0.45 * sstep(-0.35, 0.10, edge + 0.4 * warpB)) * sstep(-0.19, -0.13, y) * sstep(0.31, 0.26, y)
        phase = (y + 0.030 * theta ** 1.5 + 0.022 * warpA + 0.013 * warpB) / 0.056 + np.where(x >= 0, 0.0, 0.37)
        # broken into dashes and blotches, as on him: whole, even bars made a zebra of him
        breaks = 0.18 + 0.82 * sstep(-0.22, 0.12, fbm(P * 34.0, 2, 81) + 0.25 * edge)
        bars = lines(phase, 0.20 + 0.07 * fbm(P * 21.0, 1, 82) + 0.05 * edge, 0.11) * sstep(0.55, 0.72, theta) * (1.0 - sstep(1.25, 1.75, theta + 0.18 * warpA))
        spots *= sstep(0.80, 1.20, theta)
        # the back end (what the camera sees most of all): cross bars over the rump and thighs, under the tail too
        rear = sstep(0.17, 0.23, y) * sstep(0.05, 0.45, N[:, 1])
        rbars = lines(z / 0.047 + 0.035 * np.cos(theta) / 0.047 + 0.60 * warpA + 0.38 * warpB + 4.0 * x * x / 0.047, 0.17 + 0.06 * edge, 0.12)
        bars = np.maximum(bars * (1.0 - rear), rbars * rear) * breaks
        torso_dark = np.maximum.reduce([spots * 0.82, spine * 0.96, side_line * 0.80, bars * 0.86])
    # Lou's flank spots are soft dark-brown smudges in the ticking, not crisp black rosettes
    dark += w["torso"] * torso_dark
    belly = sstep(2.15, 2.60, theta + 0.12 * warpA) * w["torso"]
    if new_coat:
        belly *= 1.0 - sstep(0.19, 0.25, y)      # 12-22: cream stays under him: it wrapped up round the back end and read as a nappy
    # 12-02 (L1): the white belly patch is wider (was 0.088 x 0.125 m) and reaches further up the lower flank, so it
    # shows from the side and in the flop, like the real one
    wp = np.sqrt((x / 0.112) ** 2 + ((y - 0.115) / 0.140) ** 2) + 0.14 * warpA + 0.06 * warpB
    belly_white = (1.0 - sstep(0.80, 1.08, wp)) * sstep(0.10, -0.42, N[:, 2]) * (z < 0.27)

    # chest necklaces + a small white locket (front of the chest/neck)
    A = np.array([0.0, -0.16, 0.25], np.float32)
    u_ax = np.array([0.0, -0.10, 0.22], np.float32)
    u_ax /= np.linalg.norm(u_ax)
    sN = (P - A) @ u_ax
    radial = (P - A) - sN[:, None] * u_ax
    frontness = -radial[:, 1] / (np.linalg.norm(radial, axis=1) + 1e-6)
    neck_lines = np.zeros(n, np.float32)
    for s0, wd in ((0.212, 0.0075), (0.166, 0.0080), (0.122, 0.0075), (0.052, 0.0070)):
        dd = np.abs(sN - s0 - 0.006 * warpA)
        neck_lines = np.maximum(neck_lines, 1.0 - sstep(wd - 0.003, wd + 0.003, dd))
    neck_lines *= sstep(-0.45, -0.05, edge + 0.30 * warpA)          # broken necklaces
    # neck: nape lines down the back, necklace rings wrapping round the sides
    back_face = sstep(-0.1, 0.5, N[:, 1] * 0.6 + N[:, 2] * 0.8)
    nape = np.zeros(n, np.float32)
    for x0, hwid in ((0.010, 0.0055), (0.031, 0.0050), (0.052, 0.0045)):
        nape = np.maximum(nape, 1.0 - sstep(hwid - 0.0015, hwid + 0.0015, np.abs(ax - x0 - 0.002 * warpB)))
    dark += w["neck"] * np.maximum(nape * back_face, 0.80 * neck_lines * sstep(-0.6, -0.1, frontness))
    chest_zone = sstep(-0.35, 0.25, frontness) * sstep(-0.16, -0.22, y) * (z > 0.22)
    chest_zone = chest_zone * np.clip(w["torso"] + w["neck"], 0, 1)
    dark = np.maximum(dark * (1.0 - chest_zone), chest_zone * neck_lines * 0.72)   # mottled necklaces, not bold bands
    lk = np.sqrt((ax / 0.015) ** 2 + ((sN - 0.096) / 0.0080) ** 2) + 0.45 * warpB + 0.25 * warpA + 0.35 * strand
    locket = 0.85 * (1.0 - sstep(0.6, 1.05, lk)) * sstep(0.2, 0.6, frontness) * (y < -0.2)

    # ---- legs: bold bars on the outside, pale inside, dark brown-black backs to the hind feet
    for key in ("FL", "FR", "BL", "BR"):
        g = LEG_GEO[key]
        wl = w["leg" + key]
        outward = N[:, 0] * g["side"]
        vis = sstep(-0.80, 0.10, outward + 0.55 * (-N[:, 1] if g["front"] else N[:, 1] * 0.3))
        # 12-02 (L4): the leg bands were crisp zebra stripes; now the phase is warped by noise, the edges are soft, the
        # bands break up round the leg and run at about 80% strength, so they read as tabby barring, not paint
        ph = z / 0.029 + 0.60 * warpA + 0.32 * warpB + (0.2 if g["front"] else 0.6)
        bars = lines(ph, 0.23 + 0.06 * fbm(P * 40.0, 1, 41) + 0.05 * edge, 0.15)
        bars *= (0.45 + 0.55 * sstep(-0.45, 0.15, edge + 0.5 * warpB)) * 0.82
        bars *= sstep(0.030, 0.048, z) * (1.0 - sstep(0.24, 0.29, z))
        leg_dark = bars * vis
        if not g["front"]:
            boot = sstep(0.05, 0.45, N[:, 1]) * (1.0 - sstep(0.108, 0.138, z + 0.006 * warpB))
            leg_dark = np.maximum(leg_dark, boot)
        if new_coat:    # 12-22: his soles are black; the pale fur round the pads showed as a rim when a paw lifted behind him
            leg_dark = np.maximum(leg_dark, sstep(-0.05, -0.45, N[:, 2]) * (1.0 - sstep(0.016, 0.032, z)))
        dark += wl * leg_dark
        inner = sstep(-0.1, -0.6, outward) * sstep(0.05, 0.12, z) * (1.0 - sstep(0.2, 0.26, z))
        belly = np.maximum(belly, wl * inner * (0.45 if g["front"] or not new_coat else 0.20))

    # ---- tail: thick dark rings, a dark tip, a darker top line
    tdist, tarc, tdir, tlen = regions["tail"]
    rings = lines(tarc / 0.046 + 0.22 * warpA + 0.08 * warpB, 0.29 + 0.04 * edge, 0.11) * (0.6 + 0.4 * sstep(-0.4, 0.1, edge))
    tip = sstep(tlen - 0.085, tlen - 0.055, tarc)
    tail_top = sstep(0.2, 0.8, N[:, 2]) * 0.35
    tail_dark = np.maximum(np.maximum(rings * sstep(0.03, 0.06, tarc), tip), tail_top)
    dark += w["tail"] * tail_dark

    # ---- head: forehead M (four bold bars), crown lines, eye liner, tan round the eyes, cheek lines
    hp = P - np.array(HEAD_C, np.float32)
    v = np.arctan2(-hp[:, 1], hp[:, 2])                  # 0 on top, +1.57 face, -1.57 back of the head
    head_dark = np.zeros(n, np.float32)

    def bar(x_top, x_bot, v_top, v_bot, hw_top, hw_bot, k=1.0, seed=0, smudge=1.0):
        """One forehead mark. 12-02 (L4): the old M was four or five long, crisp, parallel bars like a barcode. Real
        Lou's are short, thick-ended dashes that wander and fade: the centreline is wobbled by noise, the edges are
        soft and ragged, and a patchy break mask (a different noise per bar, `seed`) cuts each bar into smudges."""
        t = np.clip((v - v_top) / (v_bot - v_top), 0.0, 1.0)
        xc = x_top + (x_bot - x_top) * t + (0.0026 * warpA + 0.0016 * warpB) * smudge
        hw = hw_top + (hw_bot - hw_top) * t
        stroke = 1.0 - sstep(hw - 0.0022, hw + 0.0030, np.abs(ax - xc) + 0.0022 * edge * smudge)
        stroke *= sstep(v_top - 0.06, v_top + 0.05, v) * (1.0 - sstep(v_bot - 0.05, v_bot + 0.05, v))
        if seed:
            stroke *= sstep(0.18, 0.55, 0.62 + 1.5 * fbm(P * 52.0, 2, 70 + seed))
        return stroke * k

    for args in (
        # 12-22: an M, as in the photo: the outer legs lean in as they climb from above each brow, the inner strokes come
        # down to a V between the brows. (x_top, x_bot, v_top, v_bot, half widths top and bottom)
        (0.033, 0.047, 0.86, 1.38, 0.0019, 0.0040, 1.0, 1, 1.0),
        (0.028, 0.018, 0.68, 1.18, 0.0015, 0.0029, 0.95, 2, 1.0),
        (0.017, 0.014, 0.40, 0.96, 0.0014, 0.0023, 0.90, 3, 1.0),
        (0.015, 0.004, 0.98, 1.42, 0.0016, 0.0026, 0.95, 4, 1.0),
        (0.0, 0.0, -0.05, 0.62, 0.0014, 0.0018, 0.55, 5, 1.2),   # a thin, broken centre line up to the crown
        (0.026, 0.030, -1.35, 0.50, 0.0022, 0.0028, 0.62, 6, 1.0),  # thin crown lines between and behind the bars
        (0.050, 0.048, -1.45, 0.45, 0.0026, 0.0030, 0.62, 7, 1.0),  # side-of-crown lines down to the nape
    ):
        a = list(args)
        if new_coat and a[7] in (1, 2, 3, 4):      # 12-22: thin and broken, not thick separate blocks
            a[4] *= 1.45
            a[5] *= 1.45
            a[6] = 1.0
            a[8] = 0.6
        if new_coat and a[7] in (6, 7):            # 12-22: the back of his head is half of what a player sees of it, and it was plain
            a[4] *= 1.75
            a[5] *= 1.75
            a[6] = 0.92
            a[7] = 0
        head_dark = np.maximum(head_dark, bar(*a))
    solid = sstep(0.35, 0.60, v)                         # the forehead bars are solid, the crown lines broken
    floor = 0.72 if new_coat else 0.30
    head_dark *= solid + (1.0 - solid) * (floor + (1.0 - floor) * sstep(-0.45, -0.10, edge + 0.4 * warpA))

    # eye surroundings: a dark liner at the opening, warm tan round it (most below and at the inner corner)
    tan = np.zeros(n, np.float32)
    liner = np.zeros(n, np.float32)
    for s in (1, -1):
        e = np.array(EYE_C[s], np.float32)
        de = np.linalg.norm(P - e, axis=1)
        n_up, b_up, n_lo, b_lo = lid_axes(s)
        dirs = (P - e) / (de[:, None] + 1e-9)
        past = np.maximum(b_up - np.arccos(np.clip(dirs @ np.array(n_up, np.float32), -1, 1)),
                          b_lo - np.arccos(np.clip(dirs @ np.array(n_lo, np.float32), -1, 1)))
        # 12-02 (L2): a thin liner (the band was 4-6.5 degrees of the eyeball wide, a heavy black rim)
        # 12-10 (lid wedge): the liner is only a band along the lid edges (a few degrees either side of them). The skin out past the
        # lid circles, at the eye corners, used to be cut away; it now stays as fur-coloured skin and must not be painted dark (it made
        # dark boxes round each eye)
        edge_band = sstep(math.radians(-4.0), math.radians(-1.0), past)
        # 12-22 (Jarret: "like they have eye liner all around them"): thin and soft, strong only along the top, faint underneath
        rel = P - e
        top = sstep(-0.005, 0.007, rel[:, 2])
        band = 1.0 - sstep(math.radians(0.6), math.radians(2.6), past + 0.008 * warpB)
        liner = np.maximum(liner, (0.36 + 0.34 * top) * edge_band * band * (de < 0.040))
        below = sstep(0.004, -0.010, rel[:, 2])
        inner_c = sstep(0.0, 0.020, -rel[:, 0] * s)
        de_r = de * (0.0216 / EYE_R)      # the ring was laid out for the 12-02 eye radius
        ring = (1.0 - sstep(0.029, 0.035 + 0.005 * below, de_r + 0.002 * warpB)) * sstep(0.0230, 0.0262, de_r)
        tan = np.maximum(tan, ring * (0.22 + 0.55 * below + 0.30 * inner_c))
        corner = np.exp(-np.sum(((P - np.array((0.029 * s, -0.372, 0.543), np.float32)) / np.array((0.010, 0.02, 0.012), np.float32)) ** 2, 1))
        tan = np.maximum(tan, corner * 0.95)
    bridge = np.exp(-np.sum(((P - np.array((0.0, -0.385, 0.531), np.float32)) / np.array((0.019, 0.037, 0.028), np.float32)) ** 2, 1))
    tan = np.maximum(tan, np.clip(bridge * 0.95, 0, 1))
    Q = np.stack([ax, y, z], 1)
    nose_side = np.exp(-np.sum(((Q - np.array((0.021, -0.393, 0.507), np.float32)) / np.array((0.010, 0.022, 0.010), np.float32)) ** 2, 1))
    tan = np.maximum(tan, nose_side * 0.75)

    # cheek lines, in head azimuth / elevation (degrees) so they always sit on the skin: the "mascara" line runs
    # back from the outer corner of each eye, a second one sweeps under the eye and across the cheek
    az = np.degrees(np.arctan2(ax, -hp[:, 1]))
    el = np.degrees(np.arctan2(hp[:, 2], np.hypot(hp[:, 0], hp[:, 1])))
    cheek_lines = [
        # 12-02 (L4): fainter and broken up (they were solid near-black lines that dominated the face at night)
        ([(43.0, 6.0), (50.0, 4.5), (57.0, 2.0), (64.0, -1.5), (69.0, -4.0)], 1.15, 0.80),
        ([(34.0, -9.0), (42.0, -12.0), (51.0, -14.5), (59.0, -17.5), (65.0, -21.0)], 1.0, 0.70),
        ([(57.0, -26.0), (64.0, -29.0)], 0.8, 0.55),
    ]
    AE = np.concatenate([np.stack([az, el], 1), np.zeros((n, 1), np.float32)], 1).astype(np.float32)
    for pts, hwid, k in cheek_lines:
        best = np.full(n, 1e9, np.float32)
        for a0, a1 in zip(pts, pts[1:]):
            dd, _ = seg_dist(AE, (a0[0], a0[1], 0.0), (a1[0], a1[1], 0.0))
            best = np.minimum(best, dd)
        cheek_brk = 0.55 + 0.45 * sstep(-0.30, 0.20, fbm(P * 48.0, 2, 79))
        head_dark = np.maximum(head_dark, k * cheek_brk * (1.0 - sstep(hwid - 0.55, hwid + 0.55, best + 0.7 * warpB)) * (hp[:, 1] < 0.03))
    # 12-22: the two dark "tear" patches in the face photo, from each inner eye corner down beside the nose bridge
    if new_coat:
        for s in (1, -1):
            # measured as seen from the front (x, z), so it sits on the skin whatever its depth there
            flat = P * np.array((1.0, 0.0, 1.0), np.float32)
            d_t, _, _, _ = poly_dist(flat, [(0.029 * s, 0.0, 0.543), (0.029 * s, 0.0, 0.525), (0.038 * s, 0.0, 0.511)])
            head_dark = np.maximum(head_dark, 0.72 * (1.0 - sstep(0.0030, 0.0110, d_t + 0.0022 * warpB + 0.0006 * edge)) * (P[:, 1] < -0.352))
    # 12-22: his nose has a dusky edge on top that fades up into the bridge (face photo)
    cap = np.exp(-np.sum(((P - np.array((NOSE_C.x, NOSE_C.y + 0.001, NOSE_C.z + 0.018), np.float32)) / np.array((0.015, 0.019, 0.010), np.float32)) ** 2, 1))
    head_dark = np.maximum(head_dark, 0.82 * cap)
    dark = dark * (1.0 - w_head) + w_head * np.maximum(head_dark, liner) * (~ear)

    # ---- the face's light areas: white muzzle, upper lip and chin; tan-grey whisker pads
    white = np.zeros(n, np.float32)
    pads = np.zeros(n, np.float32)
    for s in (1, -1):
        q = ((P - np.array(PAD_C[s], np.float32)) @ np.array(pad_rot(s), np.float32)) / np.array(PAD_R, np.float32) / 1.06
        dp = np.linalg.norm(q, axis=1)
        pad = (1.0 - sstep(0.68, 1.24, dp + 0.14 * warpB + 0.05 * edge)) * (side * s > -0.5)
        pads = np.maximum(pads, pad)
        lift = 0.006 if new_coat else 0.0      # 12-22: the photo's muzzle is white well up the whisker pads
        low = sstep(PAD_C[s].z + 0.002 + lift, PAD_C[s].z - 0.012 + lift, z + 0.002 * warpB)
        inner = sstep(0.026, 0.008, ax)
        narrow = 1.0 - sstep(0.030, 0.052, ax + 0.006 * warpB + 0.002 * edge)     # white in the middle, tabby-tan out on the pads
        white = np.maximum(white, pad * narrow * np.maximum(low, inner * sstep(PAD_C[s].z + 0.006, PAD_C[s].z - 0.004, z)))
    philtrum = np.exp(-np.sum(((P - np.array((0.0, -0.402, 0.482), np.float32)) / np.array((0.013, 0.02, 0.010), np.float32)) ** 2, 1))
    chin = (1.0 - sstep(0.55, 1.45, np.linalg.norm((P - np.array(CHIN_C, np.float32)) / np.array((0.041, 0.050, 0.032) if new_coat else (0.040, 0.048, 0.028), np.float32), axis=1) + 0.30 * warpB + 0.12 * edge))
    lips = (1.0 - sstep(0.004, 0.012, np.abs(z - 0.471) - 0.004)) * (1.0 - sstep(0.026, 0.040, ax)) * (y < -0.362)
    throat = (1.0 - sstep(0.016, 0.050, ax + 0.012 * warpB + 0.003 * edge)) * sstep(0.425, 0.465, z) * (1.0 - sstep(0.47, 0.48, z)) * (y < -0.28)
    white = np.maximum.reduce([white, philtrum * 0.95, chin, lips * 0.95, throat * 0.55, locket])
    white *= (~ear)

    # whisker dots and the mouth line
    dots = np.zeros(n, np.float32)
    for s in (1, -1):
        for row, colm, p in roots[s]:
            rr = 0.0017 if row < 3 else 0.0013
            dd = np.linalg.norm(P - np.array(p, np.float32), axis=1)
            dots = np.maximum(dots, 1.0 - sstep(rr * 0.55, rr * 1.2, dd))
    # philtrum groove from the nose down, then the lip line out to each corner (snapped onto the skin)
    mouth = np.zeros(n, np.float32)
    for k, mp in enumerate(MOUTH_LINES or [[tuple(p) for p in ln] for ln in mouth_polylines()]):
        d_m, arc_m, _, len_m = poly_dist(P, mp)
        if k == 0:      # the philtrum: a crisp dark groove
            mouth = np.maximum(mouth, 1.0 - sstep(0.0008, 0.0017, d_m))
        else:           # the lips: thinner, lost in the white fur towards the corners
            fade = 0.30 - 0.24 * np.clip(arc_m / len_m, 0.0, 1.0)
            mouth = np.maximum(mouth, fade * (1.0 - sstep(0.0006, 0.0015, d_m)))

    # ---- compose
    rgb = ground.copy()
    rgb = lerp(rgb, stripe_col, np.clip(dark * (STRIPE_K + 0.10 * w_head), 0, 1))     # head marks a bit stronger: they must read
    cream = lerp(col("#b39d78"), col("#ead9b8"), tick)
    rgb = lerp(rgb, cream, np.clip(belly * (1.0 - 0.7 * dark), 0, 1))
    snow = lerp(col("#e8e6e0"), col("#fdfcf8"), np.clip(tick + 0.3, 0, 1)) if new_coat else lerp(col("#dedbd2"), col("#f7f5ef"), np.clip(tick + 0.3, 0, 1))
    rgb = lerp(rgb, snow, np.clip(belly_white * w["torso"] * (1.0 - 0.8 * dark), 0, 1))
    pad_col = lerp(col("#b0aa9b"), col("#eeeae0"), tick) if new_coat else lerp(col("#8c7a5f"), col("#d2c0a0"), tick)
    rgb = lerp(rgb, pad_col, np.clip(pads * (1.0 - 0.8 * head_dark), 0, 1) * (~ear))
    # 12-22: paler on the new coat, the cream "spectacles" round his eyes
    tan_col = lerp(col("#a3835a"), col("#e8d3a6"), tick) if new_coat else lerp(col("#8f6a42"), col("#d9b07a"), tick)
    rgb = lerp(rgb, tan_col, np.clip(tan * (1.0 - 0.85 * np.maximum(head_dark, liner)), 0, 1) * (~ear))
    rgb = lerp(rgb, snow, np.clip(white, 0, 1))
    # ears: grey-brown backs with darker rims, pale furred insides with only a hint of pink deep down
    # 12-02 (L5): the backs are the same warm tabby brown as the head (they were a cool grey), and the insides lose the
    # wood-grain moire (a hard-contrast 3.8 mm anisotropic streak texture): a soft grey-pink skin with a faint, low
    # contrast hair grain, paler towards the rim where the tufts (build_ear_fur) grow
    ear_back = lerp(col("#3a2b1e"), col("#9a7650"), 0.25 + 0.5 * tick) if not new_coat else lerp(col("#2c261f"), col("#8b7f66"), 0.25 + 0.5 * tick)
    rgb = np.where(ear[:, None], ear_back, rgb)
    furnish = np.clip(0.5 + 0.55 * perlin(P * 330.0, 52) + 0.45 * fbm(P * 60.0, 2, 53), 0, 1)
    skin_c = lerp(col("#b79a92"), col("#cdb7ac"), furnish)                     # grey-pink skin
    rim_pale = sstep(0.25, 0.85, inner_ear) * (1.0 - sstep(0.85, 1.0, inner_ear))
    pale = lerp(skin_c, col("#e6dccd"), 0.25 + 0.35 * furnish * rim_pale)
    if new_coat:
        # 12-10 (L1): the photo's ears are grey-brown outside with a darker tip and rim, and pale grey FUR inside (not pink skin)
        skin_c = lerp(col("#8f8a80"), col("#b4aea1"), furnish)
        pale = lerp(skin_c, col("#d6d0c3"), 0.20 + 0.40 * furnish * rim_pale)
        # 12-10 (ears): a warm pink blush deep in the cup (in the photo the inner ear is pink-grey skin under the fine hair), fading out up the ear
        blush = (1.0 - sstep(0.600, 0.668, z)) * inner_ear
        pale = lerp(pale, col("#c8968f"), 0.78 * blush)
        tip_dark = sstep(0.655, 0.725, z) * (1.0 - inner_ear)
        rgb = np.where(ear[:, None], lerp(rgb, col("#241e18"), 0.55 * tip_dark[:, None]), rgb)
    rgb = lerp(rgb, pale, inner_ear)
    if new_coat:
        rim_dark = sstep(0.08, 0.22, inner_ear) * (1.0 - sstep(0.40, 0.60, inner_ear)) * ear
        rgb = lerp(rgb, col("#2a231b"), 0.80 * rim_dark)
    rgb = lerp(rgb, col("#2b2017"), dots * 0.85 * (~ear))
    rgb = lerp(rgb, col("#20171a"), mouth * (~ear))
    # baked occlusion for creases (mouth, toes, ear cups)
    ao = np.clip(AO, 0.0, 1.0)
    # 12-10 (lid wedge): the walls of the lid pockets bake nearly black and read as dark boxes round each eye. Lift the occlusion in a
    # ring from 1.4 cm to 6.5 cm round each eye centre so the pocket reads as a soft shadow in the fur
    for s_eye in (1, -1):
        d_eye = np.linalg.norm(P - np.array(EYE_C[s_eye], np.float32), axis=1)
        ring = sstep(0.018, 0.025, d_eye) * (1.0 - sstep(0.048, 0.068, d_eye))
        ao = ao + (np.maximum(ao, 0.80) - ao) * (0.9 * ring)
    rgb *= (0.40 + 0.60 * ao)[:, None]
    rgb = np.clip(rgb, 0.0, 1.0)

    # ---- height for the fur normal map
    height = 0.65 * strand + 0.35 * clump * 0.8
    height *= (1.0 - 0.9 * inner_ear)       # 12-02: was 0.6; the streaky normal map added to the ear moire
    height *= (1.0 - 0.5 * mouth)

    # colour for the eyelid shells: the fur just outside the sockets
    near = np.zeros(n, bool)
    for s in (1, -1):
        de = np.linalg.norm(P - np.array(EYE_C[s], np.float32), axis=1)
        near |= (de > 0.032) & (de < 0.040) & (dark < 0.3)
    lid_col = rgb[near].mean(0) if near.any() else col("#8d877e")
    if new_coat:
        lid_col = lid_col * 0.76        # 12-22: the paler eye rings made beige lids that flashed on every blink
    # 12-02 (L2): the lids match the fur round the eye (they were mixed 15% towards near-black and read as heavy dark
    # lids); the fur shells and the baked AO already shade the socket
    return rgb.astype(np.float32), height.astype(np.float32), lid_col


def dilate(img, mask, iters):
    img = img.copy()
    m = mask.copy()
    for _ in range(iters):
        acc = np.zeros_like(img)
        cnt = np.zeros(m.shape, np.float32)
        for sh in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            mm = np.roll(m, sh, (0, 1)).astype(np.float32)
            acc += np.roll(img, sh, (0, 1)) * (mm[..., None] if img.ndim == 3 else mm)
            cnt += mm
        new = (~m) & (cnt > 0)
        if img.ndim == 3:
            img[new] = acc[new] / cnt[new][:, None]
        else:
            img[new] = acc[new] / cnt[new]
        m |= new
    return img, m


def bake_and_paint(body, roots):
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.use_denoising = False
    scene.render.bake.margin = 0
    scene.render.bake.use_clear = False
    world = bpy.data.worlds.new("World")
    scene.world = world
    world.light_settings.distance = 0.035

    mat = bpy.data.materials.new("BakeMat")
    mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    emit = nt.nodes.new("ShaderNodeEmission")
    nt.links.new(emit.outputs[0], out.inputs["Surface"])
    geo = nt.nodes.new("ShaderNodeNewGeometry")
    attr = nt.nodes.new("ShaderNodeAttribute")
    attr.attribute_name = "Mask"
    madd = nt.nodes.new("ShaderNodeVectorMath")
    madd.operation = "MULTIPLY_ADD"
    madd.inputs[1].default_value = (0.5, 0.5, 0.5)
    madd.inputs[2].default_value = (0.5, 0.5, 0.5)
    texn = nt.nodes.new("ShaderNodeTexImage")
    nt.nodes.active = texn
    body.data.materials.clear()
    body.data.materials.append(mat)
    activate(body)

    def bake(name, src, encode, btype="EMIT", samples=1):
        img = bpy.data.images.new(name, TEX, TEX, alpha=True, float_buffer=True)
        img.colorspace_settings.name = "Non-Color"
        img.pixels.foreach_set(np.zeros(TEX * TEX * 4, np.float32))
        texn.image = img
        for l in list(madd.inputs[0].links) + list(emit.inputs["Color"].links):
            nt.links.remove(l)
        if encode:
            nt.links.new(src, madd.inputs[0])
            nt.links.new(madd.outputs[0], emit.inputs["Color"])
        elif src is not None:
            nt.links.new(src, emit.inputs["Color"])
        scene.cycles.samples = samples
        bpy.ops.object.bake(type=btype, margin=0, use_clear=False)
        arr = np.empty(TEX * TEX * 4, np.float32)
        img.pixels.foreach_get(arr)
        bpy.data.images.remove(img)
        return arr.reshape(TEX, TEX, 4)

    pos = bake("BakePos", geo.outputs["Position"], True)
    nrm = bake("BakeNrm", geo.outputs["Normal"], True)
    msk = bake("BakeMask", attr.outputs["Color"], False)
    ao = bake("BakeAO", None, False, "AO", 8 if FAST else 48)
    log("bakes done")

    cov = pos[..., 0] > 0.01
    flat = cov.ravel()
    idx = np.nonzero(flat)[0]
    P = pos.reshape(-1, 4)[idx, :3] * 2.0 - 1.0
    N = nrm.reshape(-1, 4)[idx, :3] * 2.0 - 1.0
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-6
    AO = ao.reshape(-1, 4)[idx, 0]
    M = msk.reshape(-1, 4)[idx, :3]
    log("painting", len(idx), "texels")
    rgb, height, lid_col = paint_lou(P.astype(np.float32), N.astype(np.float32), AO, M, roots)
    log("paint done", "lid colour", lid_col)

    full = np.zeros((TEX * TEX, 3), np.float32)
    full[idx] = rgb
    full = full.reshape(TEX, TEX, 3)
    full, _ = dilate(full, cov, 20)

    if WRITE_CLASSIC:
        crgb, _ch, _cl = paint_lou(P.astype(np.float32), N.astype(np.float32), AO, M, roots, coat="classic")
        cfull = np.zeros((TEX * TEX, 3), np.float32)
        cfull[idx] = crgb
        cfull, _ = dilate(cfull.reshape(TEX, TEX, 3), cov, 20)
        cimg = bpy.data.images.new("LouCoatClassic", TEX, TEX, alpha=False)
        cimg.colorspace_settings.name = "sRGB"
        cpx = np.ones((TEX, TEX, 4), np.float32)
        cpx[..., :3] = cfull
        cimg.pixels.foreach_set(cpx.ravel())
        scene.render.image_settings.file_format = "WEBP"
        scene.render.image_settings.quality = 85
        cimg.save_render(COAT_CLASSIC_OUT, scene=scene)
        scene.render.image_settings.file_format = "PNG"     # the Cycles preview is a PNG
        bpy.data.images.remove(cimg)
        log("classic coat written", COAT_CLASSIC_OUT, "%.0f KB" % (os.path.getsize(COAT_CLASSIC_OUT) / 1e3))
    hfull = np.zeros(TEX * TEX, np.float32)
    hfull[idx] = height
    hfull = hfull.reshape(TEX, TEX)
    hfull, _ = dilate(hfull, cov, 20)
    k = 1.15 * (TEX / 2048.0)
    gx = (np.roll(hfull, -1, 1) - np.roll(hfull, 1, 1)) * 0.5
    gy = (np.roll(hfull, -1, 0) - np.roll(hfull, 1, 0)) * 0.5
    nmap = np.stack([-k * gx, -k * gy, np.ones_like(gx)], -1)
    nmap /= np.linalg.norm(nmap, axis=-1, keepdims=True)

    albedo = bpy.data.images.new("LouFurAlbedo", TEX, TEX, alpha=False)
    albedo.colorspace_settings.name = "sRGB"
    px = np.ones((TEX, TEX, 4), np.float32)
    px[..., :3] = full
    albedo.pixels.foreach_set(px.ravel())
    albedo.pack()
    normal = bpy.data.images.new("LouFurNormal", TEX, TEX, alpha=False)
    normal.colorspace_settings.name = "Non-Color"
    px[..., :3] = nmap * 0.5 + 0.5
    normal.pixels.foreach_set(px.ravel())
    normal.pack()

    bpy.data.materials.remove(mat)
    fur = bpy.data.materials.new("TabbyFur")
    fur.use_nodes = True
    nt = fur.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.93      # fur is matte: no plastic sheen under the env map
    bsdf.inputs["Specular IOR Level"].default_value = 0.10
    bsdf.inputs["Sheen Weight"].default_value = 0.35
    bsdf.inputs["Sheen Roughness"].default_value = 0.5
    bsdf.inputs["Sheen Tint"].default_value = (0.78, 0.77, 0.75, 1.0)
    t_alb = nt.nodes.new("ShaderNodeTexImage")
    t_alb.image = albedo
    t_nrm = nt.nodes.new("ShaderNodeTexImage")
    t_nrm.image = normal
    nmn = nt.nodes.new("ShaderNodeNormalMap")
    nmn.inputs["Strength"].default_value = 1.0
    nt.links.new(t_alb.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(t_nrm.outputs["Color"], nmn.inputs["Color"])
    nt.links.new(nmn.outputs["Normal"], bsdf.inputs["Normal"])
    body.data.materials.clear()
    body.data.materials.append(fur)
    return fur, tuple(float(c) for c in lid_col)


# ---------------------------------------------------------------------------------------------
# 3. Face & accessories
# ---------------------------------------------------------------------------------------------
def make_iris_image(size=512, pupil=True, name="LouIris"):
    """Iris texture. The game draws the pupil itself (slit by day, round at night: src/catLook.ts),
    so the exported texture has none; the pupil version only dresses the Cycles preview."""
    yy, xx = np.mgrid[0:size, 0:size].astype(np.float32)
    x = (xx + 0.5) / size * 2.0 - 1.0
    y = (yy + 0.5) / size * 2.0 - 1.0
    r = np.hypot(x, y)
    a = np.arctan2(y, x)
    pts = np.stack([np.cos(a) * 3.0, np.sin(a) * 3.0, r * 6.0], -1).reshape(-1, 3)
    fib = perlin(np.stack([np.cos(a) * 40.0, np.sin(a) * 40.0, r * 3.0], -1).reshape(-1, 3), 3).reshape(size, size)
    blot = fbm(pts * 2.0, 3, 4).reshape(size, size)
    # 12-02 (L2): a slightly brighter, cleaner iris (was #c9c58e / #b0bf93 / #8da486): with the lids raised more of it shows
    gold = col("#d3cd92")
    mid = col("#b6c59a")
    green = col("#94ab8d")
    t = np.clip(r / 0.86, 0, 1)
    rgb = np.where((t < 0.45)[..., None], lerp(gold, mid, (t / 0.45).ravel()).reshape(size, size, 3),
                   lerp(mid, green, ((t - 0.45) / 0.55).clip(0, 1).ravel()).reshape(size, size, 3))
    rgb *= (0.90 + 0.40 * fib + 0.20 * blot)[..., None]
    rgb *= (1.0 - 0.62 * sstep(0.70, 0.87, r))[..., None]               # limbal ring
    sclera = col("#c3c5a6")
    rgb = np.where((r > 0.88)[..., None], sclera * (1.0 - 0.2 * sstep(0.88, 1.0, r))[..., None], rgb)
    if pupil:
        # vertical slit pupil (squinty daylight pupil)
        ph = 0.76
        pw = 0.085 * np.clip(1.0 - (y / ph) ** 2, 0, 1)
        pup = 1.0 - sstep(-0.012, 0.012, np.abs(x) - pw)
        pup *= (np.abs(y) < ph)
        halo = (1.0 - sstep(0.0, 0.07, np.abs(x) - pw)) * (np.abs(y) < ph * 1.05)
        rgb *= (1.0 - 0.25 * halo)[..., None]
        rgb = lerp(rgb.reshape(-1, 3), col("#060505"), pup.ravel()).reshape(size, size, 3)
    # painted depth: lid shadow on top, caustic glow at the bottom of the iris
    rgb *= (1.0 - 0.30 * sstep(-0.10, 0.62, y))[..., None]     # was 0.42: the raised lids shade less of the iris
    caus = np.exp(-(((x + 0.20) / 0.30) ** 2 + ((y + 0.48) / 0.20) ** 2)) * (r < 0.86)
    rgb += (caus * 0.20)[..., None] * col("#e4efc0")
    rgb = np.clip(rgb, 0, 1)
    img = bpy.data.images.new(name, size, size, alpha=False)
    img.colorspace_settings.name = "sRGB"
    px = np.ones((size, size, 4), np.float32)
    px[..., :3] = rgb
    img.pixels.foreach_set(px.ravel())
    img.pack()
    return img


def build_eyes():
    iris = make_iris_image(256 if FAST else 512, pupil=False)
    make_iris_image(256 if FAST else 512, pupil=True, name="LouIrisPreview")
    mat = bpy.data.materials.new("CatEye")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.image = iris
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
    bsdf.inputs["Emission Strength"].default_value = 0.16        # 12-02: was 0.12; src/catLook.ts adds a faint glow at night
    bsdf.inputs["Roughness"].default_value = 0.32
    bsdf.inputs["Specular IOR Level"].default_value = 0.5
    bsdf.inputs["Coat Weight"].default_value = 1.0
    bsdf.inputs["Coat Roughness"].default_value = 0.02
    bm = bmesh.new()
    uvl = bm.loops.layers.uv.new("UVMap")
    for s in (1, -1):
        fwd, u_ax, up = eye_frame(s)
        c = EYE_C[s]
        tmp = bmesh.new()
        bmesh.ops.create_uvsphere(tmp, u_segments=28, v_segments=18, radius=EYE_R)
        rot = Matrix((u_ax, fwd, up)).transposed()  # local x->u, y->fwd, z->up
        for v in tmp.verts:
            lp = v.co.copy()
            f = lp.y / EYE_R
            if f > 0.45:  # cornea bulge
                lp.y += 0.0016 * smooth01(0.45, 1.0, f)
            v.co = c + rot @ lp
        me_tmp = bpy.data.meshes.new("tmp")
        tmp.to_mesh(me_tmp)
        tmp.free()
        off = len(bm.verts)
        vmap = [bm.verts.new(v.co) for v in me_tmp.vertices]
        for p in me_tmp.polygons:
            f = bm.faces.new([vmap[i] for i in p.vertices])
            for l in f.loops:
                d = l.vert.co - c
                l[uvl].uv = (0.5 + 0.5 * d.dot(u_ax) / EYE_R, 0.5 + 0.5 * d.dot(up) / EYE_R)
        bpy.data.meshes.remove(me_tmp)
    eyes = mesh_obj("Eyes", bm)
    eyes.data.materials.append(mat)

    glint_mat = make_mat("EyeGlint", (0.94, 0.97, 1.0), 0.1, emission=(0.94, 0.97, 1.0), emission_strength=0.75)
    bm = bmesh.new()
    for s in (1, -1):
        fwd, u_ax, up = eye_frame(s)
        # 12-10 (eyes): the catchlight is a small window, four panes with thin gaps (the photo's eye shows a window-shaped
        # reflection on the cornea beside the pupil), up and to the side of the pupil, plus a tiny second reflection opposite;
        # before it was one dot. Panes are flat boxes lying on the cornea so they hide under a closed lid
        def on_cornea(d, lift):
            d = d.normalized()
            f = d.dot(fwd)
            return EYE_C[s] + d * (EYE_R + 0.0016 * smooth01(0.45, 1.0, f) + lift), d
        pc, dn = on_cornea(fwd * 0.93 + up * 0.20 + u_ax * 0.30, 0.0003)
        t1 = (u_ax - dn * u_ax.dot(dn)).normalized()
        t2 = dn.cross(t1).normalized()
        for i in (-1, 1):
            for j in (-1, 1):
                ctr = pc + t1 * (i * 0.00165) + t2 * (j * 0.00194)
                box = bmesh.ops.create_cube(bm, size=1.0)
                for v in box["verts"]:
                    q = v.co
                    v.co = ctr + t1 * (q.x * 0.00274) + dn * (q.y * 0.00030) + t2 * (q.z * 0.00320)
        p2, dn2 = on_cornea(fwd * 0.95 - up * 0.28 - u_ax * 0.20, 0.0002)
        tmp = bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=6, radius=0.00095)
        for v in tmp["verts"]:
            v.co = p2 + Vector((v.co.x, v.co.y * 0.25, v.co.z))
    glints = mesh_obj("EyeGlints", bm)
    glints.data.materials.append(glint_mat)
    return eyes, glints


def cap_mesh(bm, center, axis, half_angle, radius, rings=10, segs=36, rim=None):
    """Spherical cap around axis; returns rows of verts from the pole to the edge. `rim` = the angle of the last ring."""
    axis = axis.normalized()
    t1 = axis.orthogonal().normalized()
    t2 = axis.cross(t1).normalized()
    rows = []
    pole = bm.verts.new(center + axis * radius)
    for i in range(1, rings + 1):
        th = half_angle * i / rings if rim is None else (half_angle if i == rings else (half_angle - rim) * i / (rings - 1))
        row = []
        for k in range(segs):
            ph = 2 * math.pi * k / segs
            d = axis * math.cos(th) + (t1 * math.cos(ph) + t2 * math.sin(ph)) * math.sin(th)
            row.append(bm.verts.new(center + d * radius))
        rows.append(row)
    for k in range(segs):
        bm.faces.new((pole, rows[0][k], rows[0][(k + 1) % segs]))
    faces_by_row = []
    for i in range(rings - 1):
        fr = []
        for k in range(segs):
            kk = (k + 1) % segs
            fr.append(bm.faces.new((rows[i][k], rows[i + 1][k], rows[i + 1][kk], rows[i][kk])))
        faces_by_row.append(fr)
    return rows, faces_by_row


def lid_axes(s):
    fwd, u_ax, up = eye_frame(s)
    e = math.radians(LID_UP_ELEV[s])
    tilt = math.radians(LID_UP_TILT)
    slant = math.radians(-5.0) * s      # almond eyes: the outer corners sit a little higher
    q_slant = Quaternion(fwd, -slant)
    n_up = q_slant @ (up * math.cos(tilt) - fwd * math.sin(tilt))
    beta_up = math.acos(max(-1.0, min(1.0, math.sin(e - tilt))))
    el = math.radians(LID_LO_ELEV)
    tl = math.radians(LID_LO_TILT)
    n_lo = q_slant @ (-up * math.cos(tl) - fwd * math.sin(tl))
    beta_lo = math.acos(max(-1.0, min(1.0, -math.sin(tl + el))))
    return n_up, beta_up, n_lo, beta_lo


def build_lids(lid_mat, rim_mat, rim_low_mat):
    """Upper lids (blinkable, one per Lid bone) and lower lids: thin spherical shells inside the sockets."""
    objs = {}
    for part in ("upper", "lower"):
        bm = bmesh.new()
        for s in (1, -1):
            n_up, b_up, n_lo, b_lo = lid_axes(s)
            if part == "upper":
                # 12-02 (L2): more rings = a thinner dark liner band (the last ring's width; was 12 / 10 rings)
                _, rows_f = cap_mesh(bm, EYE_C[s], n_up, b_up, EYE_R + 0.0012, rings=20, segs=32, rim=math.radians(3.0))
            else:
                _, rows_f = cap_mesh(bm, EYE_C[s], n_lo, b_lo, EYE_R + 0.0005, rings=18, segs=32, rim=math.radians(1.8))
            for f in rows_f[-1]:      # a dark band along each lid edge: Lou's eyeliner (fur-coloured lid behind it)
                f.material_index = 1
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        # outward normals: flip if pointing to the eye centre
        for f in bm.faces:
            c = f.calc_center_median()
            s = 1 if c.x > 0 else -1
            if f.normal.dot(c - EYE_C[s]) < 0:
                f.normal_flip()
        name = "EyelidsUpper" if part == "upper" else "EyelidsLower"
        obj = mesh_obj(name, bm)
        obj.data.materials.append(lid_mat)
        obj.data.materials.append(rim_mat if part == "upper" else rim_low_mat)
        sol = obj.modifiers.new("Solid", "SOLIDIFY")
        sol.thickness = 0.0011 if part == "upper" else 0.0009        # 12-10: was 0.0016 / 0.0012 (the lids read as brown bags)
        sol.offset = 1.0
        sol.material_offset_rim = 1
        sol.use_rim = True
        apply_mod(obj, sol)
        objs[part] = obj
    return objs["upper"], objs["lower"]


def build_nose():
    leather = make_mat("NoseLeather", srgb_to_lin((0.60, 0.42, 0.38)), roughness=0.78, spec=0.22)   # dusty brick pink, matte (12-22: beside his photo it was still red and glossy)
    k = NOSE_SIZE
    # 12-22: the lower half is longer, so the leather reaches down to the mouth as on the real Lou
    def longer(uz):
        return uz * (1.0 + 0.45 * smooth01(0.2, -0.6, uz))
    def forward(uz):
        return -0.0030 * smooth01(0.1, -0.9, uz)      # the longer tip comes forward, clear of the upper lip
    nostril = make_mat("Nostril", srgb_to_lin((0.09, 0.05, 0.05)), roughness=0.5)
    rim = make_mat("NoseRim", srgb_to_lin((0.12, 0.08, 0.07)), roughness=0.45)
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=40, v_segments=28, radius=1.0)
    for v in bm.verts:
        u = v.co.copy()
        wf = 0.34 + 0.66 * ((u.z + 1.0) / 2.0) ** 0.65   # a wide top tapering to a point (his photo)
        p = Vector((0.0222 * k.x * u.x * wf, 0.0105 * k.y * u.y + forward(u.z), 0.0138 * k.z * longer(u.z)))
        front = 1.0 if u.y < 0 else 0.0
        # philtrum notch at the bottom centre
        p.y += 0.0025 * math.exp(-((u.x / 0.18) ** 2 + ((u.z + 0.95) / 0.25) ** 2))
        # 12-10 (nose): the groove down the middle that splits his nose into two lobes at the bottom (photo), deepest low down
        p.y += 0.0024 * front * math.exp(-(u.x / 0.06) ** 2) * (0.35 + 0.65 * smooth01(0.6, -0.9, u.z))
        v.co = p
    # his leather darkens at the very tip, where it runs into the mouth line
    bm.faces.ensure_lookup_table()
    tip_z = -0.0138 * k.z * 1.45 * 0.55
    for f in bm.faces:
        if f.calc_center_median().z < tip_z:
            f.material_index = 2
    # 12-10 (nose): the nostrils are flat dark ellipsoids sunk into the leather, so their edges are smooth curves (the old ones were
    # a few quads of the sphere tagged black, which read as saw teeth up close). Each is a slanted slit, high and wide, curling down
    # towards the centre; plus a thin dark wedge at the bottom tip, as in the photo
    def surf(ux, uz):
        uy = -math.sqrt(max(0.0, 1.0 - ux * ux - uz * uz))
        wf = 0.34 + 0.66 * ((uz + 1.0) / 2.0) ** 0.65
        return Vector((0.0222 * k.x * ux * wf, 0.0105 * k.y * uy + forward(uz), 0.0138 * k.z * longer(uz)))
    pieces = []
    for sx in (1, -1):
        pieces.append((surf(0.50 * sx, -0.20), (0.0054, 0.0014, 0.0018), Matrix.Rotation(math.radians(-34.0 * sx), 4, "Y")))
    pieces.append((surf(0.0, -0.80), (0.0011, 0.0015, 0.0029), Matrix.Identity(4)))
    for c, (ra, rb, rc), rot in pieces:
        bm3 = bmesh.new()
        bmesh.ops.create_uvsphere(bm3, u_segments=16, v_segments=10, radius=1.0)
        for v3 in bm3.verts:
            q = rot @ Vector((v3.co.x * ra, v3.co.y * rb, v3.co.z * rc))
            v3.co = q + c + Vector((0.0, 0.0005, 0.0))
        nmap = [bm.verts.new(v3.co) for v3 in bm3.verts]
        for f3 in bm3.faces:
            f = bm.faces.new([nmap[v3.index] for v3 in f3.verts])
            f.material_index = 1
        bm3.free()
    mw = Matrix.Translation(NOSE_C) @ Euler((math.radians(NOSE_TILT), 0, 0)).to_matrix().to_4x4()
    bmesh.ops.transform(bm, matrix=mw, verts=bm.verts)
    # dark outline: a slightly larger shell behind the leather
    bm2 = bmesh.new()
    bmesh.ops.create_uvsphere(bm2, u_segments=20, v_segments=12, radius=1.0)
    for v in bm2.verts:
        u = v.co.copy()
        wf = 0.34 + 0.66 * ((u.z + 1.0) / 2.0) ** 0.65   # a wide top tapering to a point (his photo)
        v.co = Vector((0.0240 * k.x * u.x * wf, 0.0098 * k.y * u.y + 0.0022 + forward(u.z), 0.0146 * k.z * longer(u.z) - 0.0009 + 0.0018 * max(u.z, 0.0)))   # the dusky top edge
    bmesh.ops.transform(bm2, matrix=mw, verts=bm2.verts)
    me2 = bpy.data.meshes.new("tmp")
    bm2.to_mesh(me2)
    bm2.free()
    vmap = [bm.verts.new(v.co) for v in me2.vertices]
    for p in me2.polygons:
        f = bm.faces.new([vmap[i] for i in p.vertices])
        f.material_index = 2
    bpy.data.meshes.remove(me2)
    nose = mesh_obj("Nose", bm)
    for m in (leather, nostril, rim):
        nose.data.materials.append(m)
    return nose


def build_whiskers(body, roots):
    mat = make_mat("Whisker", srgb_to_lin((0.95, 0.94, 0.91)), roughness=0.3, spec=0.6)
    me_b = body.data
    bvh = BVHTree.FromPolygons([v.co for v in me_b.vertices], [list(p.vertices) for p in me_b.polygons])
    bm = bmesh.new()
    rnd = np.random.default_rng(7)
    for s in (1, -1):
        for row, colm, p in roots[s]:
            if row > 2 or colm == 0:
                continue
            if row == 0 and colm == 2:
                continue            # 12-02 (L6): fewer on the top row
            loc, nrm, fi, dist = bvh.find_nearest(p)
            base = loc - nrm * 0.001
            # 12-02 (L6): ~30% shorter (was 0.125-0.175 m, longer than the head is wide), uneven by up to +-18%, each one
            # curving: out, a little forward, then drooping and sweeping back at the tip, tapering to a hair
            L = (0.088 + 0.027 * (colm / 3.0) + 0.009 * (1 - row)) * rnd.uniform(0.82, 1.18)
            d = Vector((1.0 * s, -0.55 + 0.12 * colm, 0.10 - 0.16 * row)).normalized()
            droop = 0.018 + 0.005 * row + rnd.uniform(0.0, 0.010)
            p1 = base + d * L * 0.33 + Vector((0, -0.002, 0.003))
            p2 = base + d * L * 0.68 + Vector((0, 0.003, -droop * 0.40))
            p3 = base + d * L + Vector((0, 0.011 + rnd.uniform(0.0, 0.006), -droop))
            pts = bezier_pts(base, p1, p2, p3, 8)
            tube_bmesh(bm, pts, [0.00085 * (1 - i / 7.0) ** 0.9 + 0.00008 for i in range(8)], segs=5, caps=False)
        # eyebrow whiskers (12-10: four a side, 5.5 to 7.5 cm, stiffer and a little thicker, fanned up and out then sweeping back at
        # the tip like the long brow whiskers in his photos; they were three of 4 to 5 cm that read as nothing)
        for k in range(4):
            base = Vector((0.046 * s + 0.0095 * s * k, -0.343 + 0.0055 * k, 0.587 + 0.0016 * k))
            d = Vector((0.40 * s + 0.16 * s * k / 3.0, -0.40 + 0.08 * k / 3.0, 0.82 - 0.10 * k / 3.0)).normalized()
            L = (0.055 + 0.0065 * k) * rnd.uniform(0.9, 1.1)
            pts = bezier_pts(base, base + d * L * 0.4, base + d * L * 0.78 + Vector((0.006 * s, 0.003, 0)),
                             base + d * L + Vector((0.016 * s, 0.014, -0.004)), 6)
            tube_bmesh(bm, pts, [0.0011, 0.0009, 0.0007, 0.00045, 0.00025, 0.00012], segs=4, caps=False)
        # cheek (genal) whiskers
        for k in range(2):
            base = Vector((0.118 * s, -0.300 + 0.012 * k, 0.535 - 0.012 * k))
            d = Vector((1.0 * s, 0.25, 0.1)).normalized()
            L = 0.036 * rnd.uniform(0.85, 1.15)     # 12-02: 30% shorter
            pts = bezier_pts(base, base + d * L * 0.4, base + d * L * 0.7, base + d * L + Vector((0, 0.008, -0.010)), 5)
            tube_bmesh(bm, pts, [0.0008, 0.0006, 0.0004, 0.00025, 0.00012], segs=4, caps=False)
    wh = mesh_obj("Whiskers", bm)
    wh.data.materials.append(mat)
    return wh


def build_ear_fur(ears):
    # 12-02 (L5): tufted ears. 24 short fine strands became 14 short ones plus 10 longer tufts (each a little fan of four
    # fine strands) along the lower rim, rising over the ear opening like the pale tufts in Lou's photos
    mat = make_mat("EarFur", srgb_to_lin((0.90, 0.85, 0.77)), roughness=0.93, spec=0.1)
    bm = bmesh.new()
    rnd = np.random.default_rng(3)
    for s, mw in ears.items():
        for k in range(14):
            fx = rnd.uniform(-0.65, 0.65)
            tz = rnd.uniform(0.006, 0.062)
            ln = rnd.uniform(0.020, 0.036)
            base = Vector((0.050 * fx * s, 0.012 + 0.006 * (1 - abs(fx)), tz))
            d = Vector((0.6 * fx * s + 0.3 * s, -0.5, 1.0)).normalized()
            pts = bezier_pts(base, base + d * ln * 0.4, base + d * ln * 0.75 + Vector((0.004 * s, 0, 0)),
                             base + d * ln + Vector((0.010 * s, -0.003, -0.002)), 4)
            pts = [mw @ p for p in pts]
            tube_bmesh(bm, pts, [0.0013, 0.0009, 0.0005, 0.0001], segs=4, caps=False)
        for k in range(10):
            fx = -0.80 + 1.60 * k / 9.0 + rnd.uniform(-0.05, 0.05)         # across the base, left to right
            tz = 0.006 + 0.016 * (1.0 - abs(fx)) + rnd.uniform(0.0, 0.012)  # the rim dips at the middle
            ln0 = 0.030 + 0.016 * (1.0 - abs(fx)) + rnd.uniform(-0.003, 0.005)
            for j in range(4):
                ln = ln0 * rnd.uniform(0.74, 1.12)
                spread = (j - 1.5) * 0.26 + rnd.uniform(-0.08, 0.08)
                base = Vector((0.050 * fx * s + 0.0020 * (j - 1.5), 0.0125 + 0.004 * (1 - abs(fx)), tz + 0.0020 * (j - 1.5)))
                # mostly up and a little forward, fanning gently: the outer ones lean out, the inner ones in
                d = Vector((0.22 * fx * s + 0.10 * s + spread * 0.30 * s, -0.55, 1.0)).normalized()
                pts = bezier_pts(base, base + d * ln * 0.38, base + d * ln * 0.74 + Vector((0.003 * s * (1 + spread), -0.002, 0)),
                                 base + d * ln + Vector((0.007 * s * (1 + spread), -0.005, -0.002)), 5)
                pts = [mw @ p for p in pts]
                tube_bmesh(bm, pts, [0.0011, 0.0008, 0.0005, 0.0003, 0.0001], segs=4, caps=False)
        # 12-10 (ears): inner-ear furnishings. The photo's ear cup is filled with fine pale hair that sweeps up and out from the base,
        # thinning towards the tip; before, the cup was smooth grey with a few tufts along the rim. Strands root on the cup surface
        # (the same crescent profile as create_ear) and lie along it, longer and denser low in the ear
        for k in range(64):
            t = rnd.uniform(0.04, 0.66) ** 1.15                        # height up the ear (0 base .. 1 tip), more of them low down
            fx = rnd.uniform(-0.86, 0.86)
            w = 0.057 * (1.0 - t) ** 0.52 * (1.0 + 0.12 * math.sin(math.pi * t))
            dd = 0.027 * (1.0 - t) ** 0.85 + 0.0015
            cc = dd * 0.80 * (1.0 - smooth01(0.70, 0.97, t))
            a_ = math.acos(max(-1.0, min(1.0, fx)))
            x0 = w * fx * s
            y0 = 0.014 * t * t + cc * math.sin(a_) - 0.0006
            z0 = 0.118 * t
            ln = (0.022 - 0.011 * t) * rnd.uniform(0.75, 1.15)
            d = Vector((0.45 * fx * s * (0.4 + t), -0.42, 1.0)).normalized()
            pts = bezier_pts(Vector((x0, y0, z0)), Vector((x0, y0, z0)) + d * ln * 0.4,
                             Vector((x0, y0, z0)) + d * ln * 0.76 + Vector((0.003 * s * fx, -0.003, 0)),
                             Vector((x0, y0, z0)) + d * ln + Vector((0.006 * s * fx, -0.006, -0.001)), 5)
            pts = [mw @ p for p in pts]
            tube_bmesh(bm, pts, [0.0006, 0.00045, 0.0003, 0.00015, 0.00006], segs=3, caps=False)
    obj = mesh_obj("EarFur", bm)
    obj.data.materials.append(mat)
    vgl = obj.vertex_groups.new(name="Ear_L")
    vgr = obj.vertex_groups.new(name="Ear_R")
    for v in obj.data.vertices:
        (vgl if v.co.x > 0 else vgr).add([v.index], 1.0, "REPLACE")
    return obj


def _components(bm):
    """Connected vertex islands of a bmesh."""
    seen = set()
    out = []
    for v0 in bm.verts:
        if v0 in seen:
            continue
        comp, stack = [], [v0]
        seen.add(v0)
        while stack:
            v = stack.pop()
            comp.append(v)
            for e in v.link_edges:
                o = e.other_vert(v)
                if o not in seen:
                    seen.add(o)
                    stack.append(o)
        out.append(comp)
    return out


def build_paw_pads(body=None):
    mat = make_mat("PawPad", srgb_to_lin((0.06, 0.05, 0.05)), roughness=0.8, spec=0.2)   # 12-22: glossy pads mirrored the sky: a white flash under his hind paw as he walked
    bm = bmesh.new()
    spans = {}
    for key, g in LEG_GEO.items():
        # 12-10 (L2b), from cat paw anatomy: four digital pads, one under each toe (the two outer ones a little behind and to the side, so the
        # four make an arc), and ONE large metacarpal / metatarsal pad behind them with a flat back edge and three lobes along its front edge
        # (the front pad is the wider, rounder one, the hind pad smaller and more triangular). A gap about a third of a toe pad separates them.
        px = g["paw"].x
        ty = PAW_TOE_Y_FRONT if g["front"] else PAW_TOE_Y_HIND          # the toe lobes' centre line
        for i, dx in enumerate(PAW_PAD_DX):
            outer = abs(dx) > 0.02
            res = bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=6, radius=1.0)
            for v in res["verts"]:
                v.co = Vector((px + dx + v.co.x * 0.0080, ty + 0.004 + (0.007 if outer else 0.0) + v.co.y * 0.0072, 0.0042 + v.co.z * 0.0040))
        rx, ry, taper = (0.0195, 0.0125, 0.12) if g["front"] else (0.0170, 0.0120, 0.30)
        my = ty + 0.031 + ry * 0.0
        res = bmesh.ops.create_uvsphere(bm, u_segments=18, v_segments=10, radius=1.0)
        for v in res["verts"]:
            ux, uy = v.co.x, v.co.y
            if uy < 0.0:  # forward half: three lobes along the front edge (left, middle, right)
                a = math.atan2(uy, ux)
                lobes = sum(math.exp(-(((a - (-math.pi / 2 + k)) / 0.30) ** 2)) for k in (-0.72, 0.0, 0.72))
                r = 1.0 + 0.30 * min(1.0, lobes) * min(1.0, -uy * 1.6)
                ux, uy = ux * r, uy * r
            else:         # back half: flatter, and narrower toward the heel (more so on the hind pad)
                uy *= 0.75
                ux *= 1.0 - taper * uy
            v.co = Vector((px + ux * rx, my + uy * ry, 0.0047 + v.co.z * 0.0044))
    if body is not None:
        # drape every pad onto the sole: its underside at most 0.8 mm proud of the fur skin, the rest buried in the
        # paw, so it reads as a pad on the sole from any angle and never as a black bead hanging under the foot
        me_b = body.data
        bvh = BVHTree.FromPolygons([v.co for v in me_b.vertices], [list(p.vertices) for p in me_b.polygons])
        for comp in _components(bm):
            zs = [v.co.z for v in comp]
            z0, z1 = min(zs), max(zs)
            hits = {}
            for v in comp:
                hit = bvh.ray_cast(Vector((v.co.x, v.co.y, -0.05)), Vector((0.0, 0.0, 1.0)), 0.2)[0]
                if hit is not None and hit.z < 0.03:
                    hits[v] = hit.z
            fallback = sum(hits.values()) / len(hits) if hits else 0.0
            # 12-10 (L2b): the sole under a toe is curved and slightly lumpy, so follow it through two smoothing passes (a clean pad outline,
            # not a ragged one), then stand the pad proud of the skin (its underside 1.2 mm below it)
            hs = {v: hits.get(v, fallback) for v in comp}
            for _ in range(2):
                hs = {v: 0.5 * hs[v] + 0.5 * (sum(hs[e.other_vert(v)] for e in v.link_edges) / max(1, len(v.link_edges))) for v in comp}
            for v in comp:
                t = (v.co.z - z0) / max(z1 - z0, 1e-6)
                lift = -0.0012 + 0.0020 * t if t <= 0.5 else -0.0002 + 0.008 * (t - 0.5)  # underside 1.2 mm below the skin: the pad stands proud of the sole
                v.co.z = hs[v] + lift
    obj = mesh_obj("PawPads", bm)
    obj.data.materials.append(mat)
    # bmesh primitive ops don't keep creation order, so bind each vertex to its nearest paw
    vgs = {key: obj.vertex_groups.new(name=f"Leg_{key}_Paw") for key in LEG_GEO}
    for v in obj.data.vertices:
        key = min(LEG_GEO, key=lambda k: (Vector((LEG_GEO[k]["paw"].x, LEG_GEO[k]["paw"].y, 0.0)) - v.co).length)
        vgs[key].add([v.index], 1.0, "REPLACE")
    return obj


def build_collar():
    mat_collar = make_mat("NoirCollar", srgb_to_lin((0.42, 0.06, 0.10)), roughness=0.42, metallic=0.05, sheen=0.4)
    mat_brass = make_mat("BrassTag", srgb_to_lin((0.93, 0.74, 0.30)), roughness=0.22, metallic=0.95)
    mat_enamel = make_mat("TagEnamel", srgb_to_lin((0.07, 0.05, 0.05)), roughness=0.35)
    # flat band following the original ring path
    N = 40
    path = []
    for i in range(N):
        a = 2.0 * math.pi * i / N
        path.append(Vector((0.084 * math.cos(a), -0.218 + 0.084 * math.sin(a), 0.415 - 0.018 * math.sin(a))))
    prof = []
    hh, ht = 0.0115, 0.0042
    for k in range(12):
        a = 2.0 * math.pi * k / 12
        cx, cz = math.cos(a), math.sin(a)
        sx = math.copysign(abs(cx) ** 0.35, cx)
        sz = math.copysign(abs(cz) ** 0.35, cz)
        prof.append((sx * ht, sz * hh))
    bm = bmesh.new()
    rings = []
    for i, p in enumerate(path):
        t = (path[(i + 1) % N] - path[i - 1]).normalized()
        r = (p - Vector((0.0, -0.218, p.z))).normalized()
        r = (r - t * r.dot(t)).normalized()
        vv = t.cross(r).normalized()
        if vv.z < 0:
            vv = -vv
        rings.append([bm.verts.new(p + r * a + vv * b) for a, b in prof])
    for i in range(N):
        ii = (i + 1) % N
        for k in range(12):
            kk = (k + 1) % 12
            bm.faces.new((rings[i][k], rings[i][kk], rings[ii][kk], rings[ii][k]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    # stitched gold studs on the front half
    for i in range(N):
        a = 2.0 * math.pi * i / N
        if math.sin(a) > -0.35 or i % 2:
            continue
        p = path[i]
        r = (p - Vector((0.0, -0.218, p.z))).normalized()
        res = bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=6, radius=0.0026)
        for v in res["verts"]:
            v.co = p + r * 0.0042 + Vector((v.co.x, v.co.y, v.co.z * 1.0))
            v.select = True
        for f in bm.faces:
            if all(vv in res["verts"] for vv in f.verts):
                f.material_index = 1
    collar = mesh_obj("Collar", bm)
    collar.data.materials.append(mat_collar)
    collar.data.materials.append(mat_brass)

    # tag: brass poker-chip disc with a raised rim, a jump ring up to the collar, "LOU" in black enamel
    tc = Vector((0.0, -0.306, 0.382))
    bm = bmesh.new()
    R, th = 0.021, 0.0042
    seg = 32
    prof = [(0.0, -th * 0.5 + 0.0008), (R * 0.80, -th * 0.5 + 0.0008), (R * 0.84, -th * 0.5), (R * 0.97, -th * 0.5 - 0.0002),
            (R, -th * 0.25), (R, th * 0.25), (R * 0.97, th * 0.5), (R * 0.84, th * 0.5), (R * 0.80, th * 0.5 - 0.0008), (0.0, th * 0.5 - 0.0008)]
    rings = []
    for k in range(seg):
        a = 2.0 * math.pi * k / seg
        rings.append([bm.verts.new(tc + Vector((r * math.cos(a), yv, r * math.sin(a)))) for r, yv in prof])
    for k in range(seg):
        kk = (k + 1) % seg
        for j in range(len(prof) - 1):
            a1, a2, b1, b2 = rings[k][j], rings[k][j + 1], rings[kk][j + 1], rings[kk][j]
            if j == 0 or j == len(prof) - 2:
                pass
            bm.faces.new((a1, a2, b1, b2))
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-7)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    ring_res = bmesh.ops.create_circle(bm, cap_ends=False, segments=16, radius=0.0062)
    ring_verts = ring_res["verts"]
    jr_c = Vector((0.0, -0.3055, 0.4085))
    # sweep a small tube around the jump-ring circle (ring in the YZ plane)
    for v in ring_verts:
        bm.verts.remove(v)
    jr_pts = [jr_c + Vector((0.0, 0.0062 * math.cos(2 * math.pi * i / 16), 0.0062 * math.sin(2 * math.pi * i / 16))) for i in range(17)]
    tube_bmesh(bm, jr_pts, [0.0012] * 17, segs=6, caps=False)
    tag = mesh_obj("CollarTag", bm)
    tag.data.materials.append(mat_brass)

    cu = bpy.data.curves.new("LouText", "FONT")
    cu.body = "LOU"
    cu.size = 0.0145
    cu.extrude = 0.00045
    cu.align_x = "CENTER"
    cu.align_y = "CENTER"
    cu.resolution_u = 3
    cu.space_character = 1.05
    txt = bpy.data.objects.new("CollarTagText", cu)
    link(txt)
    txt.location = (0.0, tc.y - th * 0.5 + 0.0008 - 0.00045, tc.z - 0.0005)
    txt.rotation_euler = (math.radians(90), 0, 0)
    activate(txt)
    bpy.ops.object.convert(target="MESH")
    txt = bpy.context.view_layer.objects.active
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    txt.name = "CollarTagText"
    txt.data.materials.clear()
    txt.data.materials.append(mat_enamel)
    # back side engraving too, so the tag reads when it flips
    return collar, tag, txt, mat_brass


def build_cig_and_vape(mat_brass):
    mat_cig_paper = make_mat("CigPaper", (0.96, 0.94, 0.90), roughness=0.8)
    mat_cig_filter = make_mat("CigFilter", (0.78, 0.46, 0.20), roughness=0.72)
    mat_cig_ash = make_mat("CigAsh", (0.34, 0.33, 0.34), roughness=0.95)
    mat_cig_ember = make_mat("CigEmber", (0.95, 0.25, 0.04), roughness=0.9, emission=(1.0, 0.36, 0.05), emission_strength=6.0)
    d = CIG_DIR
    # 12-10 (L2a): the same cigarette (the lit end stays exactly where it was) but round (14 sides, was 10: up close it was an octagon), with a
    # rounded mouth end on the filter, a paper that narrows a hair toward the burn, an ash with a swollen lip and a dome-ended ember.
    # Same five meshes, same four materials + brass.
    p_filter = CIG_ROOT + d * 0.026
    p_gold = CIG_ROOT + d * 0.031
    p_paper = CIG_ROOT + d * 0.090
    p_ash = CIG_ROOT + d * 0.097
    p_ember = CIG_ROOT + d * 0.104
    parts = []

    def along(*ts):
        return [CIG_ROOT + d * t for t in ts]

    for name, pts, radii, mat, sg in (
        ("CigFilter", along(0.0, 0.0035, 0.026), (0.0060, 0.0074, 0.0076), mat_cig_filter, 14),
        ("CigGoldBand", [p_filter, p_gold], (0.0077, 0.0077), mat_brass, 14),
        ("CigPaper", along(0.031, 0.062, 0.090), (0.0074, 0.00735, 0.0072), mat_cig_paper, 14),
        ("CigAsh", along(0.090, 0.0935, 0.097), (0.0071, 0.0074, 0.0066), mat_cig_ash, 14),
        ("CigEmber", along(0.097, 0.1005, 0.104), (0.0066, 0.0060, 0.0045), mat_cig_ember, 14),
    ):
        o = create_tube(name, pts, list(radii), segs=sg)
        o.data.materials.append(mat)
        parts.append(o)

    mat_vape_body = make_mat("VapeBody", (0.14, 0.16, 0.24), roughness=0.22, metallic=0.88)
    mat_vape_tank = make_mat("VapeTank", (0.18, 0.88, 0.95), roughness=0.1, emission=(0.15, 0.85, 1.0), emission_strength=1.4)
    mat_vape_led = make_mat("VapeLED", (0.2, 0.95, 1.0), roughness=0.15, emission=(0.2, 0.95, 1.0), emission_strength=4.2)
    v_tip = VAPE_ROOT + VAPE_DIR * 0.022
    v_tank = VAPE_ROOT + VAPE_DIR * 0.052
    v_body = VAPE_ROOT + VAPE_DIR * 0.112
    for name, a, b, r, mat, sg in (("VapeDripTip", VAPE_ROOT, v_tip, (0.008, 0.009), mat_vape_body, 10),
                                   ("VapeTank", v_tip, v_tank, (0.015, 0.015), mat_vape_tank, 12),
                                   ("VapeBody", v_tank, v_body, (0.017, 0.016), mat_vape_body, 8)):
        o = create_tube(name, [a, b], list(r), segs=sg)
        o.data.materials.append(mat)
        parts.append(o)
    led = create_ellipsoid("VapeLED", (v_tank + v_body) * 0.5 + Vector((0, -0.014, 0.008)), (0.007, 0.004, 0.014), 10, 8)
    led.data.materials.append(mat_vape_led)
    parts.append(led)
    return parts, p_ember


# ---------------------------------------------------------------------------------------------
# 4. Rig
# ---------------------------------------------------------------------------------------------
def build_rig(ears):
    arm_data = bpy.data.armatures.new("CatRig")
    arm = bpy.data.objects.new("CatRig", arm_data)
    link(arm)
    activate(arm)
    bpy.ops.object.mode_set(mode="EDIT")
    eb = arm_data.edit_bones

    def add(name, h, t, parent=None, connected=False, roll=0.0):
        b = eb.new(name)
        b.head = Vector(h)
        b.tail = Vector(t)
        b.roll = roll
        if parent is not None:
            b.parent = eb[parent]
            b.use_connect = connected
        return b

    add("Root", (0, 0, 0.28), (0, -0.1, 0.28))
    add("Spine", (0, 0.14, 0.30), (0, -0.14, 0.31), "Root")
    add("Neck", (0, -0.18, 0.33), (0, -0.24, 0.48), "Spine")
    add("Head", (0, -0.24, 0.48), (0, -0.28, 0.62), "Neck", True)
    add("Jaw", (0, -0.300, 0.497), (0, -0.352, 0.474), "Head")
    for s, lab in ((1, "L"), (-1, "R")):
        mw = ears[s]
        add("Ear_" + lab, mw @ Vector((0, 0.004, 0.012)), mw @ Vector((0, 0.010, 0.125)), "Head")
        fwd, u_ax, up = eye_frame(s)
        add("Lid_" + lab, EYE_C[s], EYE_C[s] + fwd * 0.03, "Head")
    add("Tail1", (0, 0.25, 0.34), (0, 0.34, 0.40), "Spine")
    add("Tail2", (0, 0.34, 0.40), (0.02, 0.43, 0.54), "Tail1", True)
    add("Tail3", (0.02, 0.43, 0.54), (0.02, 0.42, 0.70), "Tail2", True)
    add("Tail4", (0.02, 0.42, 0.70), (-0.02, 0.356, 0.758), "Tail3", True)
    add("Belly", (0, 0.06, 0.25), (0, 0.06, 0.15), "Root")
    for key, g in LEG_GEO.items():
        parent = "Spine" if g["front"] else "Root"
        add(f"Leg_{key}", g["top"], g["mid"], parent)
        add(f"Leg_{key}_Lower", g["mid"], g["low"], f"Leg_{key}", True)
        add(f"Leg_{key}_Paw", g["low"], g["toe"], f"Leg_{key}_Lower", True)
    bpy.ops.object.mode_set(mode="OBJECT")
    for pb in arm.pose.bones:
        pb.rotation_mode = "QUATERNION"
    return arm


# ---------------------------------------------------------------------------------------------
# 5. Animation authoring: rest-space FK + analytic two-bone leg IK, keyed per frame
# ---------------------------------------------------------------------------------------------
AXES = {"x": Vector((1, 0, 0)), "y": Vector((0, 1, 0)), "z": Vector((0, 0, 1))}


class Pose:
    def __init__(self):
        self.root_t = Vector((0, 0, 0))
        self.root_r = []
        self.rots = {}
        self.locs = {}
        self.feet = {}
        self.ground = None
        self.ground_w = 1.0
        self.lift = 0.0
        self.blink = {1: 0.0, -1: 0.0}

    def r(self, bone, x=0.0, y=0.0, z=0.0):
        lst = self.rots.setdefault(bone, [])
        for ax, v in (("x", x), ("y", y), ("z", z)):
            if v:
                lst.append((AXES[ax], v))
        return self

    def rv(self, bone, axis, deg):
        self.rots.setdefault(bone, []).append((Vector(axis).normalized(), deg))
        return self

    def root(self, t=None, x=0.0, y=0.0, z=0.0):
        if t is not None:
            self.root_t = Vector(t)
        for ax, v in (("x", x), ("y", y), ("z", z)):
            if v:
                self.root_r.append((AXES[ax], v))
        return self

    def lids(self, l, r=None):
        self.blink = {1: l, -1: l if r is None else r}
        return self


def qcompose(lst):
    q = Quaternion()
    for axis, deg in lst:
        q = Quaternion(axis, math.radians(deg)) @ q
    return q


class Animator:
    def __init__(self, arm):
        self.arm = arm
        self.pb = arm.pose.bones
        self.rest_q = {b.name: b.matrix_local.to_quaternion() for b in arm.data.bones}
        self.rest_inv = {b.name: b.matrix_local.inverted() for b in arm.data.bones}
        self.leg_data = {}
        for key, g in LEG_GEO.items():
            self.leg_data[key] = dict(chain=(f"Leg_{key}", f"Leg_{key}_Lower", f"Leg_{key}_Paw"),
                                      sole=g["sole"].copy(), low=g["low"].copy(), toe=g["toe"].copy())
        # blink axis/sign per eye: rotation that moves the upper lid edge down
        self.lid_axis = {}
        for s in (1, -1):
            fwd, u_ax, up = eye_frame(s)
            n_up, b_up, n_lo, b_lo = lid_axes(s)
            edge = (fwd * math.cos(math.radians(LID_UP_ELEV[s])) + up * math.sin(math.radians(LID_UP_ELEV[s])))
            q = Quaternion(u_ax, math.radians(10))
            sign = 1.0 if (q @ edge).z < edge.z else -1.0
            close = LID_UP_ELEV[s] - LID_LO_ELEV + 4.0
            self.lid_axis[s] = (u_ax * sign, close)
        self.diag = {}

    def upd(self):
        bpy.context.view_layer.update()

    def world_pt(self, bone, p):
        return self.pb[bone].matrix @ (self.rest_inv[bone] @ Vector(p))

    def reset(self):
        for pb in self.pb:
            pb.location = (0, 0, 0)
            pb.rotation_quaternion = (1, 0, 0, 0)
            pb.scale = (1, 1, 1)

    def set_root(self, P, t):
        rq = self.rest_q["Root"]
        q = qcompose(P.root_r)
        self.pb["Root"].rotation_quaternion = rq.inverted() @ q @ rq
        self.pb["Root"].location = rq.inverted() @ t

    def apply(self, P):
        self.reset()
        self.set_root(P, P.root_t)
        for b, lst in P.rots.items():
            rq = self.rest_q[b]
            self.pb[b].rotation_quaternion = rq.inverted() @ qcompose(lst) @ rq
        for b, v in P.locs.items():
            self.pb[b].location = self.rest_q[b].inverted() @ Vector(v)
        for s, lab in ((1, "L"), (-1, "R")):
            axis, close = self.lid_axis[s]
            ang = P.blink[s] * close
            if ang:
                rq = self.rest_q["Lid_" + lab]
                self.pb["Lid_" + lab].rotation_quaternion = rq.inverted() @ Quaternion(axis, math.radians(ang)) @ rq
        self.upd()
        if P.ground:
            zmin = min(self.world_pt(b, p).z for b, p in P.ground)
            t = P.root_t.copy()
            t.z -= zmin * P.ground_w
            t.z += P.lift
            self.set_root(P, t)
            self.upd()
        for key, spec in P.feet.items():
            self.place_leg(key, spec)

    def place_leg(self, key, spec):
        LD = self.leg_data[key]
        A, B, C = LD["chain"]
        pitch = spec.get("pitch", 0.0)
        Rp = Matrix.Rotation(math.radians(pitch), 3, "X")
        if "wrist" in spec:
            target = Vector(spec["wrist"])
        else:
            target = Vector(spec["sole"]) + Rp @ (LD["low"] - LD["sole"])
        paw_dir = Vector(spec["paw_dir"]) if "paw_dir" in spec else Rp @ (LD["toe"] - LD["low"])
        err = self.two_bone_ik(A, B, target)
        self.diag[key] = err
        self.orient(C, paw_dir)

    def two_bone_ik(self, A, B, target):
        pa, pbn = self.pb[A], self.pb[B]
        S = pa.head.copy()
        K = pbn.head.copy()
        Wt = pbn.tail.copy()
        L1 = (K - S).length
        L2 = (Wt - K).length
        D = (target - S).length
        Dc = min(max(D, abs(L1 - L2) + 1e-4), (L1 + L2) * 0.9995)
        g_des = math.acos(max(-1.0, min(1.0, (L1 * L1 + L2 * L2 - Dc * Dc) / (2 * L1 * L2))))
        v1 = S - K
        v2 = Wt - K
        g_cur = v1.angle(v2)
        nrm = v1.cross(v2)
        if nrm.length < 1e-9:
            nrm = pa.matrix.to_3x3() @ Vector((1, 0, 0))
        nrm.normalize()
        best = None
        for sg in (1.0, -1.0):
            R = Matrix.Rotation(sg * (g_des - g_cur), 3, nrm)
            gn = v1.angle(R @ v2)
            if best is None or abs(gn - g_des) < best[0]:
                best = (abs(gn - g_des), R)
        R4 = best[1].to_4x4()
        pbn.matrix = Matrix.Translation(K) @ R4 @ Matrix.Translation(-K) @ pbn.matrix
        self.upd()
        Wt = pbn.tail.copy()
        q = (Wt - S).rotation_difference(target - S)
        pa.matrix = Matrix.Translation(S) @ q.to_matrix().to_4x4() @ Matrix.Translation(-S) @ pa.matrix
        self.upd()
        return D - Dc

    def orient(self, C, d):
        pc = self.pb[C]
        H = pc.head.copy()
        q = (pc.tail - pc.head).rotation_difference(d)
        pc.matrix = Matrix.Translation(H) @ q.to_matrix().to_4x4() @ Matrix.Translation(-H) @ pc.matrix
        self.upd()

    def make_action(self, name, nframes, fn):
        only = os.environ.get("LOU_ANIM_CLIPS")
        if only and name not in only.split(","):
            return
        arm = self.arm
        act = bpy.data.actions.new(name=name)
        arm.animation_data.action = act
        prev = {}
        worst = {}
        # frame 1 is keyed twice: the very first insert into a new action re-evaluates the armature and keys
        # part of the rest pose instead (every clip used to start on a half-rest frame, a pop at each loop)
        for i in [0] + list(range(nframes + 1)):
            t = i / nframes
            P = fn(t)
            self.diag = {}
            self.apply(P)
            for k, e in self.diag.items():
                worst[k] = max(worst.get(k, 0.0), e)
            f = 1 + i
            for pb in self.pb:
                q = pb.rotation_quaternion.copy()
                if pb.name in prev and prev[pb.name].dot(q) < 0:
                    q.negate()
                    pb.rotation_quaternion = q
                prev[pb.name] = q
                pb.keyframe_insert("location", frame=f)
                pb.keyframe_insert("rotation_quaternion", frame=f)
        track = arm.animation_data.nla_tracks.new()
        track.name = name
        strip = track.strips.new(name, 1, act)
        strip.name = name
        arm.animation_data.action = None
        short = {k: round(v, 3) for k, v in worst.items() if v > 0.004}
        log("action", name, "%d frames (%.2fs)" % (nframes + 1, nframes / FPS), ("IK short " + str(short)) if short else "")


def pulse(t, c, w):
    d = abs(t - c)
    d = min(d, 1.0 - d)
    if d >= w:
        return 0.0
    return 0.5 + 0.5 * math.cos(math.pi * d / w)


def pulse_s(t, c, w):
    """pulse() for a time in seconds on a clip longer than a second: no wrap (pulse() wraps at 1.0, for clips run on a 0..1 phase)."""
    d = abs(t - c)
    if d >= w:
        return 0.0
    return 0.5 + 0.5 * math.cos(math.pi * d / w)


def keyed(t, keys):
    """Piecewise smoothstep interpolation through (t, value) keys."""
    if t <= keys[0][0]:
        return keys[0][1]
    for (t0, v0), (t1, v1) in zip(keys, keys[1:]):
        if t <= t1:
            u = (t - t0) / max(t1 - t0, 1e-9)
            u = u * u * (3 - 2 * u)
            return v0 + (v1 - v0) * u
    return keys[-1][1]


def env(t, a, b, c, d):
    """0 before a, ramps to 1 by b, holds, back to 0 between c and d."""
    return smooth01(a, b, t) * (1.0 - smooth01(c, d, t))


def keyp(t, keys):
    """Monotone cubic (PCHIP) through (t, value) keys, at rest at both ends: smooth with no overshoot between keys (a fall speeds up, then stops)."""
    xs = [k[0] for k in keys]
    ys = [k[1] for k in keys]
    n = len(keys)
    if t <= xs[0]:
        return ys[0]
    if t >= xs[-1]:
        return ys[-1]
    h = [xs[i + 1] - xs[i] for i in range(n - 1)]
    d = [(ys[i + 1] - ys[i]) / h[i] for i in range(n - 1)]
    m = [0.0] * n
    for i in range(1, n - 1):
        if d[i - 1] * d[i] > 0.0:
            w1 = 2.0 * h[i] + h[i - 1]
            w2 = h[i] + 2.0 * h[i - 1]
            m[i] = (w1 + w2) / (w1 / d[i - 1] + w2 / d[i])
    for i in range(n - 1):
        if t <= xs[i + 1]:
            u = (t - xs[i]) / h[i]
            return ((2 * u ** 3 - 3 * u ** 2 + 1) * ys[i] + (u ** 3 - 2 * u ** 2 + u) * h[i] * m[i] +
                    (-2 * u ** 3 + 3 * u ** 2) * ys[i + 1] + (u ** 3 - u ** 2) * h[i] * m[i + 1])
    return ys[-1]


SIN = math.sin
TAU = 2.0 * math.pi
REAR_CONTACTS = [("Root", (0.0, 0.05, 0.130)), ("Root", (0.0, 0.12, 0.136)), ("Root", (0.0, 0.19, 0.152)),
                 ("Root", (0.07, 0.19, 0.160)), ("Root", (-0.07, 0.19, 0.160)), ("Root", (0.0, 0.245, 0.185)),
                 ("Root", (0.0, 0.275, 0.235)), ("Root", (0.0, 0.29, 0.29))]


# ---------------- Gaits: Walk, Trot and Run share one engine (gait_feet / gait_trunk / gait_shoulders / gait_tail).
# Reference: Muybridge's cat plates (Animal Locomotion, 1887: 716 walking, 718 trotting, 720 galloping) and
# cat gait studies (Galvez-Lopez et al. 2011, Zoology 114): a cat walks in LATERAL sequence (left hind,
# left fore, right hind, right fore; the fore lands ~25-30% of a cycle after the hind on its side) with each
# paw down ~65% of the cycle, the paws set close to the midline, the head carried low and steady while the
# shoulder blades roll up over the back in turn; it trots on diagonal pairs with a short float between them,
# and gallops in a rotary sequence (hind left, hind right, fore right, fore left) with the back curling to
# bring the hind paws far forward, then stretching out, and a flight after each pair.
#
# Each paw's stance is a straight line along the body at a constant rate, so a planted paw moves exactly
# D metres per cycle (model scale 1) through the whole stance, including the heel/wrist roll at toe-off,
# which pivots on the toe pads. src/catMotion.ts sets each clip's cadence from its D: keep them in sync.
#
# per paw: touchdown phase, duty (share of the cycle the paw is down), stance centre (y from the rest sole,
# + is backward), track half-width (x), swing lift, heel/wrist roll at toe-off, swing tuck, reach before
# touchdown (paw pitch, degrees) and over: how far the swing reaches past the touchdown spot before setting
# the paw back on it (share of the sweep, default 0.10)
GAIT_WALK = dict(D=0.30, feet={
    "BL": dict(td=0.00, duty=0.66, c=0.000, x=0.070, lift=0.034, heel=34.0, tuck=48.0, reach=-6.0),
    "FL": dict(td=0.27, duty=0.63, c=0.034, x=0.063, lift=0.044, heel=30.0, tuck=78.0, reach=-10.0),
    "BR": dict(td=0.50, duty=0.66, c=0.000, x=0.070, lift=0.034, heel=34.0, tuck=48.0, reach=-6.0),
    "FR": dict(td=0.77, duty=0.63, c=0.034, x=0.063, lift=0.044, heel=30.0, tuck=78.0, reach=-10.0),
})
GAIT_TROT = dict(D=0.98, feet={
    "BL": dict(td=0.00, duty=0.27, c=-0.010, x=0.072, lift=0.050, heel=38.0, tuck=40.0, reach=-8.0),
    "FR": dict(td=0.02, duty=0.24, c=0.052, x=0.066, lift=0.058, heel=40.0, tuck=100.0, reach=-12.0, over=0.04),
    "BR": dict(td=0.50, duty=0.27, c=-0.010, x=0.072, lift=0.050, heel=38.0, tuck=40.0, reach=-8.0),
    "FL": dict(td=0.52, duty=0.24, c=0.052, x=0.066, lift=0.058, heel=40.0, tuck=100.0, reach=-12.0, over=0.04),
})
GAIT_RUN = dict(D=1.65, feet={
    "BL": dict(td=0.00, duty=0.18, c=-0.030, x=0.062, lift=0.080, heel=40.0, tuck=36.0, reach=-6.0),
    "BR": dict(td=0.08, duty=0.18, c=-0.030, x=0.062, lift=0.080, heel=40.0, tuck=36.0, reach=-6.0),
    "FR": dict(td=0.40, duty=0.13, c=0.045, x=0.060, lift=0.080, heel=46.0, tuck=112.0, reach=-20.0, over=0.03),
    "FL": dict(td=0.48, duty=0.13, c=0.045, x=0.060, lift=0.080, heel=46.0, tuck=112.0, reach=-20.0, over=0.03),
})
# toe pads relative to the sole contact (the paw rolls over them as the heel / wrist lifts)
GAIT_TOE = {"FL": Vector((0.0, -0.022, 0.0)), "FR": Vector((0.0, -0.022, 0.0)),
            "BL": Vector((0.0, -0.023, 0.0)), "BR": Vector((0.0, -0.023, 0.0))}


def min_jerk(s):
    s = min(1.0, max(0.0, s))
    return s * s * s * (10.0 - 15.0 * s + 6.0 * s * s)


def gait_feet(P, t, gait, rest_sole):
    """Place the four paws for gait phase t. Returns {key: (stance 0..1 or None, slide)}: how far through its
    stance each paw is, and where the paw sits along its sweep (-0.5 forward .. +0.5 back), for the
    shoulder blades."""
    D = gait["D"]
    out = {}
    for key, g in gait["feet"].items():
        base = rest_sole[key]
        side = 1.0 if key[1] == "L" else -1.0
        front = key[0] == "F"
        duty = g["duty"]
        S = D * duty
        toe = GAIT_TOE[key]
        x = side * g["x"]
        y0 = base.y + toe.y + g["c"]  # toe pads at mid-stance
        ph = (t - g["td"]) % 1.0
        if ph < duty:
            s = ph / duty
            y = y0 + S * (s - 0.5)
            z = 0.0
            pitch = g["heel"] * smooth01(0.52, 1.0, s) ** 1.4
            out[key] = (s, s - 0.5)
        else:
            s = (ph - duty) / (1.0 - duty)
            over = g.get("over", 0.10) * S
            e = min_jerk(s / 0.84) * (1.0 + over / S) - (over / S) * smooth01(0.84, 1.0, s)
            y = (y0 + S * 0.5) - S * e
            z = g["lift"] * math.sin(math.pi * (s ** (0.78 if front else 0.9)))
            pitch = keyed(s, [(0.0, g["heel"]), (0.34 if front else 0.4, g["tuck"]), (0.80, g["reach"]), (1.0, 0.0)])
            x += side * 0.010 * math.sin(math.pi * s)
            out[key] = (None, 0.5 - e)
        Rp = Matrix.Rotation(math.radians(pitch), 3, "X")
        tp = Vector((x, y, z))
        P.feet[key] = dict(sole=tp + Rp @ (-toe), pitch=pitch)
    return out


GAIT_ROOT = Vector((0.0, 0.0, 0.28))      # Root bone head (the trunk's pivot)
GAIT_HIP = Vector((0.0, 0.18, 0.29))      # between the hip joints
GAIT_SPINE = Vector((0.0, 0.14, 0.30))    # Spine bone head (the back bends here)
GAIT_SHOULDER = Vector((0.0, -0.158, 0.29))
GAIT_NECK = Vector((0.0, -0.18, 0.33))
GAIT_HEADJ = Vector((0.0, -0.24, 0.48))


def gait_quat(pitch=0.0, roll=0.0, yaw=0.0):
    return qcompose([(AXES["x"], pitch), (AXES["y"], roll), (AXES["z"], yaw)])


def gait_rot(P, bone, q):
    axis, ang = q.to_axis_angle()
    if abs(ang) > 1e-7:
        P.rv(bone, axis, math.degrees(ang))


def gait_trunk(P, hips=(0.0, 0.0, 0.0), chest=(0.0, 0.0, 0.0), root_rot=(0.0, 0.0, 0.0), chest_rot=(0.0, 0.0, 0.0),
               head_keep=0.85, head_down=0.0, head_bob=0.35, chest_mean=0.0):
    """Body for a gait frame, solved so the joints land where they're asked to.
    hips / chest = (side, fore-aft, height) offsets of the hip joints and the shoulders from rest (+ fore-aft is
    backward); root_rot / chest_rot = (pitch, roll, yaw) of the pelvis and the chest in degrees, both in the
    world (pitch + is nose down, roll + is left side down, yaw + is nose to the left). The chest gets its height
    by bending the back (Spine pivots at its rear end) and any fore-aft offset by sliding along it. The neck and
    head take back head_keep of the chest's turn, so the head stays level and looking ahead, and the neck soaks
    up all but head_bob of the chest's bounce about chest_mean (cats carry their heads steadily)."""
    R = gait_quat(*root_rot)
    t = GAIT_HIP + Vector(hips) - GAIT_ROOT - R @ (GAIT_HIP - GAIT_ROOT)
    P.root(t=t, x=root_rot[0], y=root_rot[1], z=root_rot[2])
    sp = GAIT_ROOT + t + R @ (GAIT_SPINE - GAIT_ROOT)
    C = gait_quat(*chest_rot)
    want = GAIT_SHOULDER + Vector(chest)
    dz = want.z - (sp + C @ (GAIT_SHOULDER - GAIT_SPINE)).z
    C = Quaternion(AXES["x"], -math.asin(max(-0.5, min(0.5, dz / 0.30)))) @ C
    slide = want - (sp + C @ (GAIT_SHOULDER - GAIT_SPINE))
    gait_rot(P, "Spine", R.inverted() @ C)
    if slide.length > 1e-6:
        P.locs["Spine"] = tuple(R.inverted() @ slide)
    down = Quaternion(AXES["x"], math.radians(head_down))
    H = down @ Quaternion().slerp(C, 1.0 - head_keep)
    N = C.slerp(H, 0.55)
    gait_rot(P, "Neck", C.inverted() @ N)
    gait_rot(P, "Head", N.inverted() @ H)
    # hold the head's height: where it is now vs. where a still trunk would carry it
    nb = sp + slide + C @ (GAIT_NECK - GAIT_SPINE)
    hc = nb + N @ (GAIT_HEADJ - GAIT_NECK) + H @ (HEAD_C - GAIT_HEADJ)
    still = GAIT_NECK + down @ (HEAD_C - GAIT_NECK)
    want_z = still.z + chest_mean + head_bob * (chest[2] - chest_mean)
    lift = max(-0.02, min(0.02, want_z - hc.z))
    P.locs["Neck"] = tuple(C.inverted() @ Vector((0.0, 0.0, lift)))


def gait_shoulders(P, feet, lift, slide):
    """The shoulder blades: each one rides up over the back while its paw is down (the trunk hangs between
    them) and slides with the leg, forward as the paw reaches and back as it pushes off."""
    for key in ("FL", "FR"):
        s, pos = feet[key]
        up = lift * math.sin(math.pi * s) if s is not None else 0.0
        P.locs[f"Leg_{key}"] = (0.0, slide * 2.0 * pos, up)


def gait_tail(P, t, carry, sway, bounce, lag=0.85, sway_phase=0.0, bounce_phase=0.0):
    """Tail carried in a loose S (carry: pitch of Tail1..4, - is down / back), swinging side to side once a
    stride and bouncing twice, each joint a little later than the one before."""
    for i, b in enumerate(("Tail1", "Tail2", "Tail3", "Tail4")):
        a = TAU * t - lag * i
        P.r(b, x=carry[i] + bounce * (0.6 + 0.4 * i) * SIN(2.0 * (a - bounce_phase)),
            z=sway * (0.55 + 0.3 * i) * SIN(a - sway_phase))


def author_animations(arm):
    an = Animator(arm)
    arm.animation_data_create()
    LD = an.leg_data
    rest_sole = {k: v["sole"].copy() for k, v in LD.items()}

    def plant(P, keys=("FL", "FR", "BL", "BR")):
        for k in keys:
            P.feet[k] = dict(sole=rest_sole[k], pitch=0.0)

    def tail_sway(P, t, amp=12.0, lift=0.0, base=0.0):
        P.r("Tail1", x=base, y=amp * SIN(TAU * t))
        P.r("Tail2", x=lift, y=amp * 1.2 * SIN(TAU * t - 0.8))
        P.r("Tail3", y=amp * 1.3 * SIN(TAU * t - 1.6))
        P.r("Tail4", y=amp * 1.4 * SIN(TAU * t - 2.4))

    # ---------------- Idle (8 s loop): standing and alive. A breath every 2.7 s, his weight rolling slowly from side to side over planted paws, a look to the
    # left and one to the right, each ear twitching on its own, the tail swaying and flicking, a double blink and one slow blink, a paw shifted now and then.
    # (a 2.5 s loop of a few degrees read as a model standing still; catLook.ts adds the glances at things on top)
    IDLE_DUR = 8.0

    def idle(t):
        P = Pose()
        T = t * IDLE_DUR
        ph = TAU * t
        br = SIN(TAU * 3.0 * t)                               # three breaths in the 8 s
        sway = SIN(ph)                                        # the weight shift: right, then left
        P.root(t=(0.011 * sway, 0.0, 0.0025 * br - 0.002 * abs(sway)), y=-1.4 * sway, z=0.9 * SIN(2.0 * ph + 0.6), x=0.5 * br)
        P.r("Spine", x=1.1 * br, z=-1.2 * sway)
        P.locs["Belly"] = (0.0, 0.0, -0.0055 * (0.5 + 0.5 * br))
        # head: eases to one side, holds, eases to the other; the neck takes a share and the nose drifts with each breath
        look = keyp(T, [(0.0, 0.0), (0.9, 0.0), (1.6, 11.0), (2.7, 11.0), (3.4, 0.0), (4.3, 0.0), (4.9, -9.0), (5.9, -9.0), (6.6, 0.0), (8.0, 0.0)])
        P.r("Neck", x=-1.2 * br, z=0.4 * look)
        P.r("Head", x=1.8 * SIN(TAU * 3.0 * t + 0.8), z=0.6 * look, y=2.5 * SIN(ph + 1.4))
        # ears: the left twitches, the right does later, both turn to a sound near the end
        el = pulse_s(T, 1.3, 0.28)
        er = pulse_s(T, 4.1, 0.30)
        eb = pulse_s(T, 6.9, 0.40)
        P.r("Ear_L", y=16 * el + 9 * eb, x=-8 * el - 5 * eb)
        P.r("Ear_R", y=-14 * er - 9 * eb, x=-8 * er - 5 * eb, z=-3 * SIN(2.0 * ph))
        # eyes: a double blink, and a slow one
        b = max(pulse_s(T, 2.20, 0.10), pulse_s(T, 2.62, 0.10), pulse_s(T, 6.2, 0.26))
        P.lids(b, b)
        # tail: a slow S-sway, a lazy flick at the tip, a lift of the whole tail at the end
        t2 = (2.0 * t) % 1.0
        tail_sway(P, t2, 11.0)
        P.r("Tail4", x=-10 * pulse_s(T, 3.0, 0.5) - 14 * pulse_s(T, 6.8, 0.6), z=14 * pulse_s(T, 3.1, 0.22) - 10 * pulse_s(T, 3.45, 0.2))
        P.r("Tail1", x=-8 * pulse_s(T, 6.8, 0.6))
        plant(P)
        # a paw shifted: the right fore lifts a little and sets down
        sh = pulse_s(T, 5.0, 0.35)
        if sh > 0.0:
            P.feet["FR"] = dict(sole=rest_sole["FR"] + Vector((-0.004 * sh, -0.012 * sh, 0.016 * sh)), pitch=10.0 * sh)
        return P

    an.make_action("Idle", int(IDLE_DUR * 24), idle)

    # ---------------- Walk (1 cycle = 32 keys; cadence set by the game): lateral sequence, head low and level
    def walk(t):
        P = Pose()
        c2 = math.cos
        # hips ride highest over a hind paw at mid-stance (0.33 / 0.83), the shoulders over a fore (0.58 / 0.08)
        hz = -0.012 + 0.0035 * c2(2 * TAU * (t - 0.33))
        cz = -0.014 + 0.0040 * c2(2 * TAU * (t - 0.585))
        # pelvis rolls up on the standing hind leg's side and swings the stepping hip forward; the chest does
        # the same a quarter-cycle later, so the back bends gently from side to side
        gait_trunk(P, hips=(0.0, 0.0, hz), chest=(0.0, 0.0, cz),
                   root_rot=(0.6 * c2(2 * TAU * (t - 0.08)), -2.0 * c2(TAU * (t - 0.33)), 2.4 * c2(TAU * (t - 0.33))),
                   chest_rot=(0.0, -2.6 * c2(TAU * (t - 0.585)), -2.2 * c2(TAU * (t - 0.085))),
                   head_keep=0.85, head_down=7.0, head_bob=0.35, chest_mean=-0.014)
        feet = gait_feet(P, t, GAIT_WALK, rest_sole)
        gait_shoulders(P, feet, lift=0.005, slide=0.012)
        # the belly swings after the hips and bounces after each step (he's a solid boy)
        P.locs["Belly"] = (0.005 * SIN(TAU * t - 0.33 * TAU - 1.1), 0.0, 0.003 * c2(2 * TAU * (t - 0.33) - 1.2))
        gait_tail(P, t, (-44.0, -14.0, 22.0, 28.0), sway=7.0, bounce=1.6, sway_phase=0.33 * TAU + 0.6)
        P.r("Ear_L", x=-2 * SIN(2 * TAU * t))
        P.r("Ear_R", x=-2 * SIN(2 * TAU * t))
        return P

    an.make_action("Walk", 32, walk)

    # ---------------- Trot (1 cycle = 32 keys): diagonal pairs with a short float between them
    def trot(t):
        P = Pose()
        c2 = math.cos
        # lowest as each diagonal pair takes the weight (0.13 / 0.63), up in the float between
        hz = -0.016 - 0.0055 * c2(2 * TAU * (t - 0.135))
        cz = -0.018 - 0.0060 * c2(2 * TAU * (t - 0.14))
        gait_trunk(P, hips=(0.0, 0.0, hz), chest=(0.0, 0.0, cz),
                   root_rot=(1.0 * c2(2 * TAU * (t - 0.05)), -1.2 * c2(TAU * (t - 0.13)), 2.0 * c2(TAU * (t - 0.13))),
                   chest_rot=(0.5, 1.4 * c2(TAU * (t - 0.14)), -1.8 * c2(TAU * (t - 0.14))),
                   head_keep=0.9, head_down=5.0, head_bob=0.3, chest_mean=-0.018)
        feet = gait_feet(P, t, GAIT_TROT, rest_sole)
        gait_shoulders(P, feet, lift=0.006, slide=0.022)
        P.locs["Belly"] = (0.003 * SIN(TAU * (t - 0.13) - 1.0), 0.0, 0.005 * c2(2 * TAU * (t - 0.135) - 1.3))
        gait_tail(P, t, (-58.0, -10.0, 18.0, 22.0), sway=4.0, bounce=3.0, sway_phase=0.13 * TAU + 0.6,
                  bounce_phase=0.135 * TAU + 0.6)
        P.r("Ear_L", x=-6 + 2 * SIN(2 * TAU * t), y=4)
        P.r("Ear_R", x=-6 + 2 * SIN(2 * TAU * t), y=-4)
        return P

    an.make_action("Trot", 32, trot)

    # ---------------- Puff (1.5 s): savour a drag, eyes shut, then exhale skyward
    def puff(t):
        P = Pose()
        inh = env(t, 0.0, 0.30, 0.34, 0.45)
        exh = env(t, 0.36, 0.50, 0.70, 1.0)
        P.r("Spine", x=-2.0 * inh)
        P.locs["Belly"] = (0, 0, -0.006 * inh)
        P.r("Neck", x=4 * inh - 8 * exh, z=-5 * inh)
        P.r("Head", x=6 * inh - 16 * exh, y=-5 * inh + 5 * exh, z=-6 * inh + 4 * exh)
        P.r("Jaw", x=6 * exh)
        P.lids(min(1.0, 0.95 * inh + 0.35 * exh), min(1.0, 0.95 * inh + 0.30 * exh))
        P.r("Ear_L", y=8 * exh)
        P.r("Ear_R", y=-8 * exh)
        P.r("Tail1", y=12 * inh - 14 * exh)
        P.r("Tail4", x=-15 * exh)
        return P

    an.make_action("Puff", 36, puff)

    # ---------------- Sit base, shared by Sit / Drive / Beg / Dance
    def sit_base(P, w=1.0, pitch=50.0, head_fix=None, hind_pitch=-58.0, front=True, spine=20.0):
        # rump rotates under (Root), the chest stays less steep (Spine bends forward) so the
        # front paws still reach the floor on Lou's short legs
        P.root(x=-pitch * w)
        P.r("Spine", x=spine * w)
        hf = (pitch - spine) * 0.85 if head_fix is None else head_fix
        P.r("Neck", x=hf * 0.6 * w)
        P.r("Head", x=hf * 0.4 * w)
        P.ground = REAR_CONTACTS + [("Leg_BL", (HIND_X, 0.16, 0.18)), ("Leg_BR", (-HIND_X, 0.16, 0.18))]
        P.ground_w = w
        P.r("Tail1", x=-55 * w, z=30 * w)      # the tail sweeps out to one side and round, instead of trailing straight back
        P.r("Tail2", x=-25 * w, z=55 * w)
        P.r("Tail3", z=55 * w, x=-10 * w)
        P.r("Tail4", z=45 * w)

    def sit_feet(P, w=1.0, front=True, spread=0.0):
        an.apply(P)  # body solved first so feet can be placed relative to the posed shoulders/hips
        sh = {k: an.pb[f"Leg_{k}"].head.copy() for k in ("FL", "FR", "BL", "BR")}
        # the hind feet go under the haunches, so the rump sits round on the ground with only the feet showing (12-22: placed far
        # forward they pulled the thighs out into two thin bent sticks with a hole under him). Upright (begging, driving, dancing:
        # front paws off the floor) they stand flat and apart, so they show in front of the belly.
        hx, hy, hp = (0.040, 0.20, -40.0) if front else (0.075, 0.0, -70.0)
        for k in ("BL", "BR"):
            s = 1 if k[1] == "L" else -1
            tgt = Vector((s * (HIND_X + hx), sh["FL"].y + hy, 0.0))
            P.feet[k] = dict(sole=rest_sole[k].lerp(tgt, w), pitch=hp * w)
        if front:
            for k in ("FL", "FR"):
                s = 1 if k[1] == "L" else -1
                tgt = Vector((s * (FRONT_X - 0.010 + spread), sh[k].y - 0.018, 0.0))
                P.feet[k] = dict(sole=rest_sole[k].lerp(tgt, w), pitch=0.0)
        return sh

    # Sit (8 s loop): sitting and alive. Three breaths, a look to the left and one to the right, each ear twitching on its own, a double blink and a slow
    # blink, the tail tip flicking around the paws.
    SIT_DUR = 8.0

    def sit(t):
        P = Pose()
        T = t * SIT_DUR
        ph = TAU * t
        sit_base(P)
        br = SIN(TAU * 3.0 * t)
        P.r("Spine", x=1.1 * br)
        P.locs["Belly"] = (0, 0.002 * br, -0.003 * br)
        look = keyp(T, [(0.0, 0.0), (1.2, 0.0), (2.0, 12.0), (3.4, 12.0), (4.2, 0.0), (5.0, 0.0), (5.7, -10.0), (6.8, -10.0), (7.5, 0.0), (8.0, 0.0)])
        P.r("Neck", z=0.4 * look)
        P.r("Head", z=0.6 * look, x=1.2 * SIN(TAU * 3.0 * t + 0.8), y=2.0 * SIN(ph + 1.0))
        el = pulse_s(T, 1.0, 0.25)
        er = pulse_s(T, 4.6, 0.28)
        eb = pulse_s(T, 6.0, 0.38)
        P.r("Ear_L", y=14 * el + 8 * eb, x=-6 * el - 4 * eb)
        P.r("Ear_R", y=-12 * er - 8 * eb, x=-6 * er - 4 * eb, z=-3 * SIN(2.0 * ph))
        b = max(pulse_s(T, 2.60, 0.10), pulse_s(T, 3.05, 0.10), pulse_s(T, 7.1, 0.26))
        P.lids(b, b)
        P.r("Tail3", z=3.0 * SIN(2.0 * ph))
        P.r("Tail4", z=18 * pulse_s(T, 3.2, 0.35) - 10 * pulse_s(T, 3.65, 0.3) + 14 * pulse_s(T, 6.6, 0.4) - 8 * pulse_s(T, 7.0, 0.3))
        sit_feet(P)
        return P

    an.make_action("Sit", int(SIT_DUR * 24), sit)

    # ---------------- Beg (1.9 s one-shot): sit up on the haunches, paws up, little wave
    def beg(t):
        P = Pose()
        w = env(t, 0.0, 0.28, 0.76, 1.0)
        sit_base(P, w, pitch=62.0, head_fix=48.0, spine=-5.0)
        P.r("Head", y=10 * w, x=6 * w)
        P.r("Ear_L", y=10 * w)
        P.r("Ear_R", y=-10 * w)
        P.lids(-0.25 * w, -0.25 * w)
        sh = sit_feet(P, w, front=False)
        up = smooth01(0.15, 0.40, t) * (1.0 - smooth01(0.70, 0.92, t))
        wave = SIN(TAU * 3.0 * t) * env(t, 0.32, 0.40, 0.66, 0.74)
        for k in ("FL", "FR"):
            s = 1 if k[1] == "L" else -1
            planted = rest_sole[k] + (LD[k]["low"] - LD[k]["sole"])
            raised = sh[k] + Vector((-0.032 * s, -0.075, 0.030 + 0.025 * wave * s))
            P.feet[k] = dict(wrist=planted.lerp(raised, up), paw_dir=Vector((0, -0.25, -1.0)).lerp(Vector((0, -1.0, -0.5)), 1 - up))
        return P

    an.make_action("Beg", 44, beg)

    # ---------------- Steal (1.0 s one-shot): crouch, right paw swipes the goods
    def steal(t):
        P = Pose()
        w = env(t, 0.0, 0.25, 0.70, 1.0)
        P.root(t=(0.0, 0.02 * w, -0.045 * w), z=-7 * w, x=3 * w)
        P.r("Spine", z=-6 * w)
        P.r("Head", z=-12 * w, x=10 * w)
        P.r("Ear_L", x=6 * w)
        P.r("Ear_R", x=6 * w)
        P.lids(-0.3 * w, -0.3 * w)
        plant(P, ("FL", "BL", "BR"))
        sw = env(t, 0.22, 0.35, 0.62, 0.82)
        path = keyed(t, [(0.22, 0.0), (0.42, 1.0), (0.58, 2.0), (0.82, 3.0)])
        p0 = rest_sole["FR"] + (LD["FR"]["low"] - LD["FR"]["sole"])
        p1 = Vector((-0.10, -0.34, 0.12))
        p2 = Vector((-0.03, -0.27, 0.07))
        if path <= 1.0:
            wr = p0.lerp(p1, path)
        elif path <= 2.0:
            wr = p1.lerp(p2, path - 1.0)
        else:
            wr = p2.lerp(p0, path - 2.0)
        P.feet["FR"] = dict(wrist=wr, paw_dir=Vector((0.0, -0.7, -0.7)).lerp(Vector((0.3, -0.9, -0.3)), sw))
        P.r("Tail1", y=-15 * w)
        P.r("Tail4", x=-20 * sw)
        return P

    an.make_action("Steal", 24, steal)

    # ---------------- VapeRip (2.0 s one-shot): lean back, big rip, cloud to the sky
    def vape(t):
        P = Pose()
        inh = env(t, 0.0, 0.30, 0.36, 0.48)
        exh = env(t, 0.38, 0.55, 0.78, 1.0)
        P.root(t=(0, 0, -0.014 * exh), x=-2.5 * exh)
        P.r("Spine", x=-3 * inh - 5 * exh)
        P.locs["Belly"] = (0, 0, -0.008 * inh)
        P.r("Neck", x=6 * inh - 14 * exh, z=-4 * inh)
        P.r("Head", x=8 * inh - 22 * exh, y=-6 * inh + 6 * exh, z=-8 * inh)
        P.r("Jaw", x=10 * exh)
        P.lids(min(1.0, inh + 0.85 * exh), min(1.0, inh + 0.8 * exh))
        P.r("Ear_L", y=12 * exh, x=-8 * exh)
        P.r("Ear_R", y=-12 * exh, x=-8 * exh)
        P.r("Tail1", y=15 * inh - 18 * exh)
        P.r("Tail3", y=-20 * exh)
        plant(P)
        return P

    an.make_action("VapeRip", 48, vape)

    # ---------------- Run (1 cycle = 48 keys; a fore paw is down only 13% of it): rotary gallop. The back
    # curls to swing the hind paws far forward (gathered flight, ~0.84), then stretches out as they push
    # (extended flight, ~0.33)
    def run(t):
        P = Pose()
        c2 = math.cos
        flex = c2(TAU * (t - 0.84))  # 1 = curled, -1 = stretched
        hips_y = 0.034 * c2(TAU * (t - 0.30))  # the pelvis slides back as the back stretches
        chest_y = 0.014 * c2(TAU * (t - 0.62))
        # up in both flights (0.33 stretched, 0.84 curled), down as each pair takes the weight
        hz = -0.010 + 0.016 * c2(2 * TAU * (t - 0.33))
        cz = -0.016 + 0.015 * c2(2 * TAU * (t - 0.27))
        # the curl is mostly in the loins: the pelvis tucks under while the chest stays nearly level
        gait_trunk(P, hips=(0.0, hips_y, hz), chest=(0.0, chest_y, cz),
                   root_rot=(-15.0 * flex + 1.5 * c2(TAU * (t - 0.55)), 1.5 * c2(TAU * (t - 0.12)), 1.5 * c2(TAU * (t - 0.12))),
                   chest_rot=(4.0 * flex + 5.0 * c2(TAU * (t - 0.58)), -1.5 * c2(TAU * (t - 0.52)), -1.2 * c2(TAU * (t - 0.52))),
                   head_keep=0.8, head_down=4.0, head_bob=0.3, chest_mean=-0.016)
        feet = gait_feet(P, t, GAIT_RUN, rest_sole)
        gait_shoulders(P, feet, lift=0.006, slide=0.032)
        P.locs["Belly"] = (0.0, 0.004 * flex, 0.008 * c2(2 * TAU * (t - 0.33) - 1.4))
        # tail streams out behind as a counterweight, rippling with the back
        gait_tail(P, t, (-72.0, -6.0, 6.0, 10.0), sway=3.0, bounce=0.0, lag=0.9)
        for i, b in enumerate(("Tail1", "Tail2", "Tail3", "Tail4")):
            P.r(b, x=(5.0 + 3.0 * i) * SIN(TAU * (t - 0.84) - 0.9 * i))
        P.r("Ear_L", x=-22, y=8)
        P.r("Ear_R", x=-22, y=-8)
        P.lids(-0.15, -0.15)
        return P

    an.make_action("Run", 48, run)

    # ---------------- Jump (1.0 s loop): tucked mid-air pose with a little float
    def jump(t):
        P = Pose()
        ph = TAU * t
        P.root(t=(0, 0, 0.004 * SIN(ph)), x=-6 + 2 * SIN(ph))
        P.r("Spine", x=10 + 2 * SIN(ph))
        P.r("Neck", x=-6)
        P.r("Head", x=10 + 2 * SIN(ph + 1))
        P.locs["Belly"] = (0, 0, 0.006 * SIN(ph - 1.0))
        for k in ("FL", "FR"):
            s = 1 if k[1] == "L" else -1
            P.feet[k] = dict(sole=Vector((s * 0.072, -0.245, 0.165 + 0.004 * SIN(ph))), pitch=105.0)
        for k in ("BL", "BR"):
            s = 1 if k[1] == "L" else -1
            P.feet[k] = dict(sole=Vector((s * 0.088, 0.075, 0.105 + 0.004 * SIN(ph + 1))), pitch=35.0)
        P.r("Tail1", x=-40 + 5 * SIN(ph), y=8 * SIN(ph))
        P.r("Tail2", x=15, y=10 * SIN(ph - 0.8))
        P.r("Tail3", x=15, y=12 * SIN(ph - 1.6))
        P.r("Tail4", x=10, y=14 * SIN(ph - 2.4))
        P.r("Ear_L", x=-15, y=10)
        P.r("Ear_R", x=-15, y=-10)
        P.lids(-0.3, -0.3)
        return P

    an.make_action("Jump", 24, jump)

    # ---------------- Pounce (0.8 s one-shot): crouch + butt wiggle, leap, headbutt, land
    def pounce(t):
        P = Pose()
        rz = keyed(t, [(0, 0), (0.14, -0.05), (0.32, -0.065), (0.44, 0.03), (0.56, 0.085), (0.70, 0.03), (0.80, -0.02), (1.0, 0)])
        ry = keyed(t, [(0, 0), (0.32, 0.025), (0.46, -0.03), (0.60, -0.06), (0.76, -0.05), (1.0, 0)])
        pitch = keyed(t, [(0, 0), (0.30, 4), (0.43, -14), (0.58, 12), (0.72, 6), (1.0, 0)])
        wig = 6.0 * SIN(TAU * 3.2 * t) * env(t, 0.06, 0.12, 0.26, 0.32)
        P.root(t=(0.006 * wig / 6.0, ry, rz), x=pitch, z=wig)
        P.r("Spine", x=keyed(t, [(0, 0), (0.3, 8), (0.45, -12), (0.6, 8), (1.0, 0)]))
        P.r("Neck", x=keyed(t, [(0, 0), (0.3, -6), (0.46, -10), (0.58, 20), (0.68, 12), (1.0, 0)]))
        P.r("Head", x=keyed(t, [(0, 0), (0.3, -4), (0.48, -6), (0.58, 16), (0.70, 6), (1.0, 0)]))
        P.locs["Belly"] = (0, 0, keyed(t, [(0, 0), (0.3, 0.004), (0.45, -0.012), (0.6, 0.01), (0.75, -0.006), (1.0, 0)]))
        ears_back = env(t, 0.35, 0.48, 0.66, 0.85)
        P.r("Ear_L", x=-25 * ears_back, y=10 * ears_back)
        P.r("Ear_R", x=-25 * ears_back, y=-10 * ears_back)
        P.lids(-0.35 * env(t, 0.1, 0.3, 0.55, 0.7) + 0.6 * env(t, 0.52, 0.58, 0.62, 0.70))
        for k in ("FL", "FR"):
            base = rest_sole[k]
            air = env(t, 0.36, 0.44, 0.66, 0.74)
            fy = keyed(t, [(0, 0), (0.36, 0), (0.52, -0.16), (0.66, -0.10), (0.74, -0.06), (0.86, -0.06), (1.0, 0)])
            fz = 0.09 * air
            P.feet[k] = dict(sole=Vector((base.x, base.y + fy, fz)), pitch=40.0 * air)
        for k in ("BL", "BR"):
            base = rest_sole[k]
            air = env(t, 0.42, 0.50, 0.74, 0.82)
            fy = keyed(t, [(0, 0), (0.42, 0), (0.55, 0.10), (0.70, -0.02), (0.82, -0.05), (0.9, -0.05), (1.0, 0)])
            P.feet[k] = dict(sole=Vector((base.x, base.y + fy, 0.05 * air)), pitch=30.0 * air)
        P.r("Tail1", x=keyed(t, [(0, 0), (0.3, -10), (0.5, -45), (0.7, -30), (1.0, 0)]), y=8 * wig / 6.0)
        P.r("Tail2", x=keyed(t, [(0, 0), (0.5, -15), (1.0, 0)]))
        P.r("Tail4", x=-25 * env(t, 0.0, 0.2, 0.3, 0.45))
        return P

    an.make_action("Pounce", 19, pounce)

    # ---------------- Eat (0.75 s loop): front crouch, head in the bowl, chomp chomp
    def eat(t):
        P = Pose()
        ph = TAU * t
        P.root(t=(0, 0.0, -0.030), x=12)
        P.r("Spine", x=8)
        P.r("Neck", x=34 + 2 * SIN(2 * ph))
        P.r("Head", x=18 + 3 * SIN(2 * ph + 0.5), y=6 * SIN(ph))
        P.r("Jaw", x=13 * max(0.0, SIN(2 * ph)))
        P.r("Ear_L", x=-6, y=6 + 4 * SIN(ph))
        P.r("Ear_R", x=-6, y=-6 + 4 * SIN(ph))
        P.lids(0.42, 0.40)
        plant(P)
        tail_sway(P, t, 8.0, base=10.0)
        return P

    an.make_action("Eat", 18, eat)

    # ---------------- Drive (2.0 s loop): sit, paws on a wheel, steering and bobbing
    def drive(t):
        P = Pose()
        ph = TAU * t
        steer = 22.0 * SIN(ph) + 7.0 * SIN(2 * ph + 1.0)
        sit_base(P, 1.0, pitch=50.0, spine=16.0)
        P.root(y=-4.0 * steer / 22.0)
        P.r("Neck", x=3 * SIN(2 * ph))
        P.r("Head", z=-9 * steer / 22.0, y=-4 * steer / 22.0)
        P.r("Ear_L", y=6 * SIN(2 * ph))
        P.r("Ear_R", y=-6 * SIN(2 * ph))
        P.lids(0.15, 0.15)
        sh = sit_feet(P, 1.0, front=False)
        mid = (sh["FL"] + sh["FR"]) * 0.5
        c = mid + Vector((0.0, -0.125, -0.005))
        for k, a0 in (("FL", 55.0), ("FR", -55.0)):
            a = math.radians(a0 - steer)
            hand = c + Vector((0.066 * math.sin(a), 0.0, 0.066 * math.cos(a)))
            P.feet[k] = dict(wrist=hand + Vector((0.0, 0.028, -0.004)), paw_dir=Vector((0.0, -0.75, 0.25)))
        return P

    an.make_action("Drive", 48, drive)

    # ---------------- Flop (6 s: the drop, then a 4.5 s loop he rests in): a dramatic flop. A little hop with a lean-away first,
    # the shoulder hits, the hips follow, the legs flail then flop, the head thuds and bounces, the tail slaps; then he lies
    # on his right side breathing, tail swishing, an ear twitch, a paw curl, one half-open eye. The loop starts at 1.5 s
    # (src/catMotion.ts wraps the clip back to it); everything in it has a period of 4.5 s, 2.25 s or 1.5 s.
    FLOP_DUR, FLOP_LOOP0, FLOP_LOOP = 6.0, 1.5, 4.5

    def flop(t):
        P = Pose()
        T = t * FLOP_DUR
        ph = TAU * (T / FLOP_LOOP)
        br = SIN(2.0 * ph)                                    # a breath every 2.25 s
        down = smooth01(1.0, 1.6, T)                          # the loop's own motion fades in as the fall settles
        roll = keyp(T, [(0.0, 0.0), (0.26, 8.0), (0.40, 6.0), (0.60, -52.0), (0.74, -92.0), (0.84, -83.0), (0.94, -91.0), (1.15, -90.0)])
        lift = keyp(T, [(0.0, 0.0), (0.34, 0.0), (0.50, 0.080), (0.62, 0.050), (0.74, 0.0), (0.81, 0.020), (0.88, 0.0), (1.0, 0.0)])
        pitch = keyp(T, [(0.0, 0.0), (0.26, 4.0), (0.50, 8.0), (0.74, -3.0), (0.90, 0.0), (1.2, 0.0)])
        P.root(y=roll - 1.3 * down * br, x=pitch)
        P.lift = lift
        # legs: weight 0 standing -> 1 lying, the hind legs a beat after the front, plus a flail in the air
        fw = keyp(T, [(0.0, 0.0), (0.32, 0.0), (0.50, 0.55), (0.70, 1.0), (1.2, 1.0)])
        hw = keyp(T, [(0.0, 0.0), (0.36, 0.0), (0.56, 0.5), (0.76, 1.0), (1.2, 1.0)])
        flail = keyp(T, [(0.0, 0.0), (0.38, 0.0), (0.52, 1.0), (0.70, 0.35), (0.84, 0.0), (1.0, 0.0)])
        thud = keyp(T, [(0.0, 0.0), (0.72, 0.0), (0.78, 1.0), (0.92, -0.35), (1.08, 0.0)])   # the landing's shake through the limbs
        knead = SIN(3.0 * ph) * down                           # the upper paw works the air, slowly
        # lower fore leg (FR) reaches forward under his chin, paw curled; the upper (FL) is folded over his chest, limp
        P.r("Leg_FR", x=-55 * fw - 30 * flail + 4 * thud, y=6 * fw + 22 * flail)
        P.r("Leg_FR_Lower", x=10 * fw + 25 * flail)
        P.r("Leg_FR_Paw", x=38 * fw - 15 * flail)
        P.r("Leg_FL", x=-22 * fw - 30 * flail + 4 * thud, y=-16 * fw - 22 * flail)
        P.r("Leg_FL_Lower", x=50 * fw + 25 * flail + 4 * knead)
        P.r("Leg_FL_Paw", x=52 * fw - 15 * flail + 12 * knead)
        # hind legs: the upper (BL) stretched back and a little up, the lower (BR) bent under, toes spread
        P.r("Leg_BL", x=40 * hw - 40 * flail, y=-14 * hw - 18 * flail)
        P.r("Leg_BL_Lower", x=6 * hw + 30 * flail)
        P.r("Leg_BL_Paw", x=-16 * hw + 20 * flail + 5 * pulse_s(T, 4.2, 0.3) * down)
        P.r("Leg_BR", x=18 * hw - 40 * flail, y=14 * hw + 18 * flail)
        P.r("Leg_BR_Lower", x=34 * hw + 30 * flail)
        P.r("Leg_BR_Paw", x=-6 * hw + 20 * flail)
        # spine: a curl toward the belly as he lands, a long slow breath after
        P.r("Spine", x=6 * hw + 5 * thud, z=0.9 * down * br)
        P.locs["Belly"] = (0.0, 0.0, -0.007 * (0.5 + 0.5 * br) * (0.4 + 0.6 * down) - 0.010 * thud)
        # head and neck lag the body: they whip, thud on the ground, bounce once, then rest
        hl = keyp(T, [(0.0, 0.0), (0.30, 0.0), (0.58, 0.45), (0.80, 1.0), (0.90, 0.7), (1.05, 1.0), (1.3, 1.0)])
        P.r("Neck", x=-6 * hl + 8 * thud, y=-10 * hl)
        P.r("Head", x=6 * hl - 10 * thud, y=-8 * hl + 4 * flail, z=3 * SIN(ph) * down)
        P.r("Jaw", x=3 * hl + 4 * pulse_s(T, 3.9, 0.35) * down)
        # eyes: shut as he goes over, a dazed half-open after the thud, then closed; one slit-eye peek each loop
        lid = 1.0 - 0.45 * pulse_s(T, 1.0, 0.30) - 0.35 * pulse_s(T, 3.6 + 0.0, 0.5) * down
        lid = min(1.0, max(0.0, lid)) * smooth01(0.1, 0.3, T)
        P.lids(lid, lid)
        # tail: whips over as he goes, slaps the ground, then a slow lazy swish with a flick at the tip
        tw = keyp(T, [(0.0, 0.0), (0.40, 0.0), (0.70, 1.0), (1.2, 1.0)])
        P.r("Tail1", x=-62 * tw, z=8 * SIN(ph - 0.2) * down)
        P.r("Tail2", x=-25 * tw, y=8 * tw + 6 * SIN(ph - 0.9) * down)
        P.r("Tail3", x=-8 * tw, z=10 * SIN(ph - 1.6) * down)
        P.r("Tail4", z=14 * pulse_s(T, 3.0, 0.30) * down - 10 * pulse_s(T, 3.45, 0.28) * down + 10 * SIN(ph - 2.4) * down)
        # ears: back and flat as he drops, a twitch in the loop
        P.r("Ear_L", x=-8 * tw, y=12 * pulse_s(T, 4.9, 0.25) * down - 6 * flail)
        P.r("Ear_R", x=-8 * tw, y=-10 * flail)
        P.ground = [("Spine", (-0.155, y0, 0.30)) for y0 in (-0.12, 0.0, 0.12)] + \
                   [("Spine", (0.155, y0, 0.30)) for y0 in (-0.12, 0.0, 0.12)] + \
                   [("Root", (-0.168, 0.17, 0.275)), ("Root", (0.168, 0.17, 0.275)), ("Head", (-0.13, -0.27, 0.53)), ("Head", (0.13, -0.27, 0.53)),
                    ("Neck", (-0.09, -0.21, 0.40)), ("Spine", (-0.14, -0.16, 0.33)), ("Spine", (0.0, 0.0, 0.40)), ("Root", (0.0, 0.17, 0.40))] + \
                   [(f"Leg_{k}_Paw", tuple(LD[k]["toe"])) for k in ("FL", "FR", "BL", "BR")]
        return P

    an.make_action("Flop", int(FLOP_DUR * 24), flop)

    # ---------------- GetUp (1.1 s one-shot): out of the flop. Eyes open, the head lifts, the front end pushes up (a sphinx for a beat), the rump comes
    # up last, he stands and gives his head a shake and his tail a flick. Ends on the standing rest pose.
    GETUP_DUR = 1.1

    def getup(t):
        P = Pose()
        T = t * GETUP_DUR
        roll = keyp(T, [(0.0, -90.0), (0.18, -84.0), (0.40, -38.0), (0.58, -9.0), (0.72, 3.0), (0.86, 0.0), (1.1, 0.0)])
        P.root(y=roll, x=keyp(T, [(0.0, 0.0), (0.40, 4.0), (0.72, -2.0), (0.90, 0.0), (1.1, 0.0)]))
        fw = keyp(T, [(0.0, 1.0), (0.22, 0.85), (0.46, 0.25), (0.68, 0.0), (1.1, 0.0)])
        hw = keyp(T, [(0.0, 1.0), (0.34, 1.0), (0.58, 0.40), (0.82, 0.0), (1.1, 0.0)])
        P.r("Leg_FR", x=-55 * fw, y=6 * fw)
        P.r("Leg_FR_Lower", x=10 * fw)
        P.r("Leg_FR_Paw", x=38 * fw)
        P.r("Leg_FL", x=-22 * fw, y=-16 * fw)
        P.r("Leg_FL_Lower", x=50 * fw)
        P.r("Leg_FL_Paw", x=52 * fw)
        P.r("Leg_BL", x=40 * hw, y=-14 * hw)
        P.r("Leg_BL_Lower", x=6 * hw)
        P.r("Leg_BL_Paw", x=-16 * hw)
        P.r("Leg_BR", x=18 * hw, y=14 * hw)
        P.r("Leg_BR_Lower", x=34 * hw)
        P.r("Leg_BR_Paw", x=-6 * hw)
        P.r("Spine", x=6 * hw)
        P.locs["Belly"] = (0.0, 0.0, -0.007 * (1.0 - smooth01(0.3, 0.8, T)))
        hl = keyp(T, [(0.0, 1.0), (0.25, 0.7), (0.45, 0.0), (1.1, 0.0)])
        shake = SIN(TAU * 7.0 * (T - 0.62)) * (1.0 - smooth01(0.62, 1.05, T)) * smooth01(0.60, 0.66, T)
        lift = pulse_s(T, 0.34, 0.20)
        P.r("Neck", x=-6 * hl - 8 * lift, y=-10 * hl)
        P.r("Head", x=6 * hl - 12 * lift, y=-8 * hl + 10 * shake, z=16 * shake)
        P.r("Jaw", x=2 * hl)
        lid = 1.0 - smooth01(0.05, 0.30, T)
        P.lids(lid, lid)
        tw = keyp(T, [(0.0, 1.0), (0.55, 0.6), (0.90, 0.0), (1.1, 0.0)])
        P.r("Tail1", x=-62 * tw)
        P.r("Tail2", x=-25 * tw, y=8 * tw)
        P.r("Tail3", x=-8 * tw)
        P.r("Tail4", z=16 * pulse_s(T, 0.92, 0.12))
        P.r("Ear_L", y=14 * shake, x=-6 * hl)
        P.r("Ear_R", y=-14 * shake, x=-6 * hl)
        P.ground = [("Spine", (-0.155, y0, 0.30)) for y0 in (-0.12, 0.0, 0.12)] + \
                   [("Spine", (0.155, y0, 0.30)) for y0 in (-0.12, 0.0, 0.12)] + \
                   [("Root", (-0.168, 0.17, 0.275)), ("Root", (0.168, 0.17, 0.275)), ("Head", (-0.13, -0.27, 0.53)), ("Head", (0.13, -0.27, 0.53)),
                    ("Neck", (-0.09, -0.21, 0.40)), ("Spine", (-0.14, -0.16, 0.33)), ("Spine", (0.0, 0.0, 0.40)), ("Root", (0.0, 0.17, 0.40))] + \
                   [(f"Leg_{k}_Paw", tuple(LD[k]["toe"])) for k in ("FL", "FR", "BL", "BR")]
        return P

    an.make_action("GetUp", int(GETUP_DUR * 24), getup)

    # ---------------- Dance (1.0 s loop): sit up, hip sway, alternating paw pumps, head bob
    def dance(t):
        P = Pose()
        ph = TAU * t
        sit_base(P, 1.0, pitch=58.0, head_fix=44.0, spine=-5.0)
        P.root(t=(0.012 * SIN(ph), 0, 0), y=7.0 * SIN(ph))
        P.r("Spine", y=-5.0 * SIN(ph))
        P.r("Neck", x=6.0 * max(0.0, SIN(2 * ph)), y=-4 * SIN(ph))
        P.r("Head", y=-10.0 * SIN(ph), z=6 * SIN(ph))
        P.locs["Belly"] = (0.006 * SIN(ph), 0, 0.008 * SIN(2 * ph))
        P.r("Ear_L", y=12 * max(0.0, SIN(2 * ph)))
        P.r("Ear_R", y=-12 * max(0.0, -SIN(2 * ph)))
        P.lids(0.45, 0.45)
        P.r("Tail1", x=-55, z=10 + 25 * SIN(ph))
        sh = sit_feet(P, 1.0, front=False)
        for k, sgn in (("FL", 1.0), ("FR", -1.0)):
            s = 1 if k[1] == "L" else -1
            pump = max(0.0, sgn * SIN(2 * ph))
            wr = sh[k] + Vector((-0.010 * s, -0.070, 0.010 + 0.085 * pump))
            P.feet[k] = dict(wrist=wr, paw_dir=Vector((0.0, -0.4, 1.0)).lerp(Vector((0, -1.0, -0.3)), 1 - pump))
        return P

    an.make_action("Dance", 24, dance)

    an.reset()
    an.upd()
    return an


# ---------------------------------------------------------------------------------------------
# 6. Skinning
# ---------------------------------------------------------------------------------------------
LEG_SKIN_RAD = {True: (0.056, 0.043, 0.034, 0.030), False: (0.075, 0.051, 0.035, 0.030)}


def leg_skin(co):
    """Leg membership and per-segment weights for a body vertex (bone heat gives the flanks to the
    leg bones on a body this fat, so legs are weighted from the leg tubes instead)."""
    best = None
    for key, g in LEG_GEO.items():
        side_f = smooth01(0.0, 0.045, co.x * g["side"]) if g["front"] else smooth01(0.02, 0.07, co.x * g["side"])
        if side_f <= 0.0:
            continue
        pts = [g["top"], g["mid"], g["low"], g["toe"]]
        rad = LEG_SKIN_RAD[g["front"]]
        lens = [(pts[i + 1] - pts[i]).length for i in range(3)]
        acc = 0.0
        m = 0.0
        wsum = 0.0
        arc = 0.0
        for i in range(3):
            a, b = pts[i], pts[i + 1]
            ab = b - a
            t = max(0.0, min(1.0, (co - a).dot(ab) / ab.length_squared))
            dd = (co - (a + ab * t)).length - (rad[i] + (rad[i + 1] - rad[i]) * t)
            if i == 0 and g["front"]:
                mi = smooth01(0.034, 0.004, dd) * smooth01(0.27, 0.19, co.z)
            elif i == 0:
                mi = 0.8 * smooth01(0.032, 0.0, dd) * smooth01(0.31, 0.22, co.z) * smooth01(0.05, 0.11, co.x * g["side"])
            else:
                mi = smooth01(0.034, 0.004, dd)
            m = max(m, mi)
            wi = math.exp(-max(dd, 0.0) / 0.008)
            wsum += wi
            arc += wi * (acc + t * lens[i])
            acc += lens[i]
        arc /= max(wsum, 1e-9)
        m *= side_f
        # the whole foot (sole, toes and pads) rides the paw: the tube test above misses the sole's rim
        # the hind foot reaches back to the heel: 6.4 cm round left the heel half on the trunk, and it stayed behind as a tooth
        fc = g["paw"] + (g["toe"] - g["paw"]) * (0.35 if g["front"] else 0.15)
        foot = smooth01(0.062, 0.042, co.z) * smooth01(1.15, 0.95, math.hypot((co.x - fc.x) / 0.050, (co.y - fc.y) / (0.064 if g["front"] else 0.076)))
        m = max(m, foot)
        arc += (max(arc, lens[0] + lens[1] + 0.02) - arc) * foot
        if m <= 1e-3 or (best is not None and m <= best[0]):
            continue
        a_mid, a_low = lens[0], lens[0] + lens[1]
        w_up = 1.0 - smooth01(a_mid - 0.025, a_mid + 0.02, arc)
        w_paw = smooth01(a_low - 0.012, a_low + 0.015, arc)
        w_low = max(0.0, 1.0 - w_up - w_paw)
        best = (m, {f"Leg_{key}": w_up, f"Leg_{key}_Lower": w_low, f"Leg_{key}_Paw": w_paw})
    return best


HEAD_PLANE_P = Vector((0.0, -0.236, 0.446))
HEAD_PLANE_N = Vector((0.0, -0.38, 0.92)).normalized()


def tail_joint_arcs(arm):
    pts = [Vector(p) for p in TAIL_PTS]
    out = []
    for name in ("Tail2", "Tail3", "Tail4"):
        h = arm.data.bones[name].head_local
        best = None
        acc = 0.0
        for i in range(len(pts) - 1):
            ab = pts[i + 1] - pts[i]
            for k in range(41):
                tt = k / 40.0
                d = (h - (pts[i] + ab * tt)).length
                if best is None or d < best[0]:
                    best = (d, acc + tt * ab.length)
            acc += ab.length
        out.append(best[1])
    return out


def tail_skin(co, joints):
    """Tail membership and Tail1..4 weights by arc length along the tail tube."""
    pts = [Vector(p) for p in TAIL_PTS]
    best = None
    acc = 0.0
    for i in range(len(pts) - 1):
        a, b = pts[i], pts[i + 1]
        ab = b - a
        t = max(0.0, min(1.0, (co - a).dot(ab) / ab.length_squared))
        dd = (co - (a + ab * t)).length - (TAIL_RAD[i] + (TAIL_RAD[i + 1] - TAIL_RAD[i]) * t)
        if best is None or dd < best[0]:
            best = (dd, acc + t * ab.length, i, t)
        acc += ab.length
    dd, arc, seg, t = best
    m = smooth01(0.014, 0.002, dd) * smooth01(0.0, 0.045, arc)
    if seg == 0 and t <= 0.0:
        m = 0.0
    if m <= 1e-3:
        return None
    s = [1.0 - smooth01(j - 0.025, j + 0.025, arc) for j in joints]  # share before each joint
    w1 = s[0]
    w2 = (1.0 - s[0]) * s[1]
    w3 = (1.0 - s[1]) * s[2]
    w4 = 1.0 - s[2]
    return m, {"Tail1": w1, "Tail2": w2, "Tail3": w3, "Tail4": w4}


def trunk_skin(co):
    h = (co - HEAD_PLANE_P).dot(HEAD_PLANE_N)
    head = smooth01(-0.006, 0.026, h)
    neck = (1.0 - head) * smooth01(-0.095, -0.040, h) * smooth01(-0.05, -0.15, co.y)
    rest = max(0.0, 1.0 - head - neck)
    spine = smooth01(0.13, -0.07, co.y)
    return {"Head": head, "Neck": neck, "Spine": rest * spine, "Root": rest * (1.0 - spine)}


def soften_weights(me, raw, mask, iters=60):
    """Spread each leg-to-trunk step over a few centimetres. Weights set vertex by vertex from the leg tubes jumped from belly to leg
    between two neighbours; a leg swung forward (sit, jump, gallop, beg) then pulled that one triangle 20 cm into a black blade
    under him. The back half needs it all over, the front only low down where the front legs join; the upper chest and neck stay as
    they were, so what hangs there still sits on the fur, and so do feet, face and ears."""
    names = sorted({k for w in raw for k in w})
    W = np.zeros((len(raw), len(names)))
    col_of = {n: i for i, n in enumerate(names)}
    for i, w in enumerate(raw):
        for k, wv in w.items():
            W[i, col_of[k]] = wv
        W[i] /= W[i].sum() or 1.0
    e = np.array([ed.vertices[:] for ed in me.edges])
    a = np.concatenate([e[:, 0], e[:, 1]])
    b = np.concatenate([e[:, 1], e[:, 0]])
    deg = np.maximum(np.bincount(a, minlength=len(raw)), 1)[:, None]
    lam = np.zeros((len(raw), 1))
    for v in me.vertices:
        if mask[v.index].color[1] <= 0.5:  # not an ear
            face = smooth01(-0.19, -0.23, v.co.y) * smooth01(0.34, 0.40, v.co.z)
            lam[v.index] = 0.6 * smooth01(0.06, 0.10, v.co.z) * (1.0 - face) * max(smooth01(-0.12, -0.02, v.co.y), smooth01(0.27, 0.22, v.co.z))
    for _ in range(iters):
        acc = np.zeros_like(W)
        np.add.at(acc, a, W[b])
        W += lam * (acc / deg - W)
    return [{names[j]: float(W[i, j]) for j in np.nonzero(W[i] > 1e-4)[0]} for i in range(len(raw))]


def skin(body, arm, details):
    arm.data.pose_position = "REST"
    bpy.context.view_layer.update()
    body.parent = arm
    body.parent_type = "OBJECT"
    body.matrix_parent_inverse = arm.matrix_world.inverted()
    mod = body.modifiers.new("Armature", "ARMATURE")
    mod.object = arm
    vgs = body.vertex_groups
    for b in arm.data.bones:
        if b.name not in vgs:
            vgs.new(name=b.name)
    me = body.data
    mask = me.color_attributes["Mask"].data
    joints = tail_joint_arcs(arm)
    raw = [None] * len(me.vertices)
    for v in me.vertices:
        co = v.co
        weights = trunk_skin(co)
        tail = tail_skin(co, joints) if co.y > 0.2 else None
        if tail is not None:
            m, tw = tail
            weights = {k: wv * (1.0 - m) for k, wv in weights.items()}
            for k, wv in tw.items():
                weights[k] = weights.get(k, 0.0) + wv * m
        weights = {k: wv for k, wv in weights.items() if wv > 1e-4}
        is_ear = mask[v.index].color[1] > 0.5
        if is_ear:
            weights = {("Ear_L" if co.x > 0 else "Ear_R"): 1.0}
        else:
            leg = leg_skin(co)
            leg_m = leg[0] if leg is not None else 0.0
            if leg is not None:
                m, lw = leg
                tot = sum(weights.values())
                weights = {k: wv / tot * (1.0 - m) for k, wv in weights.items()}
                for k, wv in lw.items():
                    if wv > 1e-3:
                        weights[k] = weights.get(k, 0.0) + wv * m
            jw = smooth01(0.481, 0.465, co.z) * smooth01(0.046, 0.026, abs(co.x)) * smooth01(-0.300, -0.336, co.y)
            bw = 0.75 * smooth01(0.245, 0.150, co.z) * smooth01(0.17, 0.07, abs(co.x)) * \
                smooth01(-0.15, -0.06, co.y) * smooth01(0.27, 0.18, co.y)
            # the belly sway never reaches the legs: it used to own up to 3/4 of the hind soles, so the feet (and
            # their black pads, which ride the paw bones) parted company at the trot and the gallop
            bw *= (1.0 - leg_m) * smooth01(0.07, 0.11, co.z)
            for extra_name, ew in (("Jaw", jw), ("Belly", bw)):
                if ew > 1e-3:
                    tot = sum(weights.values())
                    weights = {k: wv / tot * (1.0 - ew) for k, wv in weights.items()}
                    weights[extra_name] = ew
        raw[v.index] = weights
    for v, weights in zip(me.vertices, soften_weights(me, raw, mask)):
        top = sorted(weights.items(), key=lambda kv: -kv[1])[:4]
        tot = sum(wv for _, wv in top) or 1.0
        gids = [g.group for g in v.groups]
        for gid in gids:
            vgs[gid].remove([v.index])
        for name, wv in top:
            vgs[name].add([v.index], wv / tot, "REPLACE")

    for obj, groups in details:
        if obj.matrix_world != Matrix.Identity(4):
            activate(obj)
            bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
        obj.parent = arm
        obj.parent_type = "OBJECT"
        obj.matrix_parent_inverse = arm.matrix_world.inverted()
        if isinstance(groups, str):
            vg = obj.vertex_groups.new(name=groups)
            vg.add(list(range(len(obj.data.vertices))), 1.0, "REPLACE")
        mod = obj.modifiers.new("Armature", "ARMATURE")
        mod.object = arm
    arm.data.pose_position = "POSE"


def build_fur_shell(body, arm):
    """Low-poly copy of the skinned body for the game's shell fur (src/catLook.ts): same bones, UVs
    and material at ~6k triangles (the body is ~33k), so 16 shells cost about 3 full-res copies."""
    shell = body.copy()
    shell.data = body.data.copy()
    shell.name = shell.data.name = "CatFurShell"
    link(shell)
    for m in list(shell.modifiers):
        shell.modifiers.remove(m)
    # 12-10 (lid wedge): at 18% the coarse triangles round the eyes had straight edges and stretched UVs, and at a grazing view their
    # shells showed as pale translucent patches at the outer eye corners. The skin within 7 cm of each eye keeps the body's density.
    keep = shell.vertex_groups.new(name="EyeKeep")
    for v in shell.data.vertices:
        if min((v.co - EYE_C[s_e]).length for s_e in (1, -1)) < 0.07:
            keep.add([v.index], 1.0, "REPLACE")
    dec = shell.modifiers.new("Decimate", "DECIMATE")
    dec.decimate_type = "COLLAPSE"
    dec.ratio = 0.18
    dec.use_collapse_triangulate = True
    dec.vertex_group = "EyeKeep"
    dec.invert_vertex_group = True  # the group marks what to keep: everything else is collapsed
    apply_mod(shell, dec)
    if "EyeKeep" in shell.vertex_groups:
        shell.vertex_groups.remove(shell.vertex_groups["EyeKeep"])
    mod = shell.modifiers.new("Armature", "ARMATURE")
    mod.object = arm
    shell.hide_render = True
    log("fur shell", len(shell.data.polygons), "tris (body", len(body.data.polygons), "faces)")
    return shell


def tip_empty(name, arm, pos):
    arm.data.pose_position = "REST"
    e = bpy.data.objects.new(name, None)
    e.empty_display_type = "SPHERE"
    e.empty_display_size = 0.02
    link(e)
    e.parent = arm
    e.parent_type = "BONE"
    e.parent_bone = "Head"
    bpy.context.view_layer.update()
    e.matrix_world = Matrix.Translation(pos)
    bpy.context.view_layer.update()
    arm.data.pose_position = "POSE"
    return e


# ---------------------------------------------------------------------------------------------
# 7. Preview render
# ---------------------------------------------------------------------------------------------
def setup_render_scene():
    scene = bpy.context.scene
    world = scene.world or bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    bg = world.node_tree.nodes.get("Background")
    bg.inputs["Color"].default_value = (0.055, 0.07, 0.11, 1.0)
    bg.inputs["Strength"].default_value = 0.9
    for name, loc, energy, size, color in (("KeyLight", (-1.2, -1.6, 1.8), 75.0, 1.4, (1.0, 0.96, 0.9)),
                                          ("RimLight", (1.1, 1.3, 1.2), 45.0, 1.0, (0.75, 0.85, 1.0)),
                                          ("FillLight", (1.4, -1.2, 0.5), 18.0, 1.6, (1.0, 0.9, 0.85))):
        ld = bpy.data.lights.new(name, type="AREA")
        ld.energy = energy
        ld.size = size
        ld.color = color
        lo = bpy.data.objects.new(name, ld)
        lo.location = loc
        lo.rotation_euler = (Vector((0, -0.15, 0.35)) - Vector(loc)).to_track_quat("-Z", "Y").to_euler()
        link(lo)
    floor_me = bpy.data.meshes.new("PreviewFloor")
    bm = bmesh.new()
    bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=3.0)
    bm.to_mesh(floor_me)
    bm.free()
    floor = bpy.data.objects.new("PreviewFloor", floor_me)
    floor.is_shadow_catcher = True
    link(floor)
    cam_data = bpy.data.cameras.new("PreviewCam")
    cam_data.lens = 50
    cam = bpy.data.objects.new("PreviewCam", cam_data)
    cam.location = (-0.72, -1.18, 0.66)
    cam.rotation_euler = (Vector((0.0, -0.10, 0.37)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    link(cam)
    scene.camera = cam
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 24 if FAST else 64
    scene.cycles.use_denoising = True
    scene.render.film_transparent = False
    scene.render.resolution_x = 1024
    scene.render.resolution_y = 1024
    scene.view_settings.view_transform = "AgX"
    return floor


def solo_track(arm, name):
    for tr in arm.animation_data.nla_tracks:
        tr.mute = tr.name != name


# ---------------------------------------------------------------------------------------------
def build_scene():
    clear_scene()
    body, ears = build_body()
    if os.environ.get("LOU_ANIM_PREVIEW"):
        arm = build_rig(ears)
        author_animations(arm)
        skin(body, arm, [])
        _anim_preview(body, arm, os.environ["LOU_ANIM_PREVIEW"])
        raise SystemExit
    roots = snap_face(body, whisker_roots())
    unwrap_body(body)
    fur, lid_col = bake_and_paint(body, roots)
    rim_mat = make_mat("LidRim", srgb_to_lin((0.17, 0.115, 0.075)), roughness=0.4)     # 12-02: dark brown, was near-black
    lid_mat = make_mat("LidFur", srgb_to_lin(lid_col), roughness=0.93, spec=0.1, sheen=0.3)
    eyes, glints = build_eyes()
    rim_low_mat = make_mat("LidRimLow", srgb_to_lin((0.36, 0.25, 0.18)), roughness=0.55)
    lid_up, lid_lo = build_lids(lid_mat, rim_mat, rim_low_mat)
    nose = build_nose()
    whiskers = build_whiskers(body, roots)
    ear_fur = build_ear_fur(ears)
    pads = build_paw_pads(body)
    collar, tag, tag_text, mat_brass = build_collar()
    cig_vape, p_ember = build_cig_and_vape(mat_brass)
    log("details built")

    arm = build_rig(ears)
    author_animations(arm)

    for obj in [lid_up]:
        for s, lab in ((1, "L"), (-1, "R")):
            vg = obj.vertex_groups.new(name="Lid_" + lab)
            vg.add([v.index for v in obj.data.vertices if (v.co.x > 0) == (s > 0)], 1.0, "REPLACE")
    details = [(eyes, "Head"), (glints, "Head"), (lid_up, None), (lid_lo, "Head"), (nose, "Head"), (whiskers, "Head"),
               (ear_fur, None), (pads, None), (collar, "Neck"), (tag, "Neck"), (tag_text, "Neck")]
    details += [(o, "Head") for o in cig_vape]
    skin(body, arm, details)
    build_fur_shell(body, arm)
    tip_empty("CigTip", arm, p_ember)
    tip_empty("VapeTip", arm, VAPE_ROOT)
    log("skinned")

    bpy.context.scene.frame_set(1)
    solo_track(arm, "Idle")
    for tr in arm.animation_data.nla_tracks:
        tr.mute = False
    bpy.ops.wm.save_as_mainfile(filepath=BLEND_OUT)
    log("saved blend")

    bpy.ops.export_scene.gltf(
        filepath=GLB_OUT,
        export_format="GLB",
        use_selection=False,
        export_animations=True,
        export_nla_strips=True,
        export_anim_slide_to_zero=True,
        export_skins=True,
        export_materials="EXPORT",
        export_image_format="WEBP",
        export_image_quality=85,
        export_draco_mesh_compression_enable=True,
        export_draco_mesh_compression_level=7,
        export_draco_position_quantization=14,
        export_draco_normal_quantization=10,
        export_draco_texcoord_quantization=12,
        export_draco_generic_quantization=12,
        export_cameras=False,
        export_lights=False,
    )
    log("exported", GLB_OUT, "%.2f MB" % (os.path.getsize(GLB_OUT) / 1e6))

    if not NO_RENDER:
        for node in bpy.data.materials["CatEye"].node_tree.nodes:
            if node.type == "TEX_IMAGE":
                node.image = bpy.data.images["LouIrisPreview"]
        setup_render_scene()
        solo_track(arm, "Idle")
        bpy.context.scene.frame_set(1)
        bpy.context.scene.render.filepath = PREVIEW_OUT
        bpy.ops.render.render(write_still=True)
        log("preview rendered")
    print("EXPORT_DONE", GLB_OUT)


if __name__ == "__main__":
    build_scene()
