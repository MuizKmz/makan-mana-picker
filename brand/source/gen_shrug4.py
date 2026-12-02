import sys, os, math
sys.path.insert(0, r"C:\Users\irfan\AppData\Local\Temp\claude\87573f3ee09a0e8e\7de37c5e-c162-487e-9d45-6c0ce2cba60e\scratchpad\mm")
from fig import *
from hat import *
OUT = r"C:\Users\irfan\AppData\Local\Temp\claude\87573f3ee09a0e8e\7de37c5e-c162-487e-9d45-6c0ce2cba60e\scratchpad\mm\out"
INK = "#111111"
G = GAP

def tangent_arm_start(C, Rc, E, W):
    """upper-arm line through elbow E whose outer edge is tangent to the shoulder circle (C, Rc)."""
    d = Rc - W / 2
    vx, vy = C[0] - E[0], C[1] - E[1]
    Lv = math.hypot(vx, vy)
    al = math.asin(d / Lv)
    base = math.atan2(vy, vx)
    a = base - al   # steeper solution (torso on the right of a left arm)
    ux, uy = math.cos(a), math.sin(a)
    t = vx * ux + vy * uy
    return (E[0] + ux * t, E[1] + uy * t)

CREASE = 0.1
SCARF_TOP = 128.0
BRIM = None
BAND_OFF = 9
def shrug(name, W=30, tilt=-6, hat_tilt=2, E=(64, 210), H=(32, 160), fist=(34, 32), ut_deg=13,
          scarf=True, ears=True, hat=dict(), torso_box=(72, 132, 184, 200), shoulder_r=40, belly=None):
    parts, cuts = [], []
    x0, y0, x1, y1 = torso_box
    if belly is None:
        torso = boolean([("add", rrect(x0, y0, x1, y1, (shoulder_r, shoulder_r, 0, 0))), ("add", poly([(x0, y1 - 10), (x1, y1 - 10), (x1 - 10, 248), (x0 + 10, 248)]))])
    else:
        bot, br, taper_in = belly
        if taper_in:
            # rounded trapezoid: shoulders wide, rounded narrower base
            torso = boolean([("add", rrect(x0, y0, x1, y1, (shoulder_r, shoulder_r, 0, 0))),
                             ("add", rpoly([(x0, y1 - 30), (x1, y1 - 30), (x1 - taper_in, bot), (x0 + taper_in, bot)], br))])
        else:
            torso = [rrect(x0, y0, x1, bot, (shoulder_r, shoulder_r, br, br))]
    parts.append((torso, None))
    neck = (128, 128)
    hops = [("add", tomb(98, 52, 158, 126, rb=14))]
    hhops = [("add", rrect(98 - G, 52 - G, 158 + G, 126 + G, (30 + G, 30 + G, 14 + G, 14 + G)))]
    if ears:
        for ex in (99, 157):
            hops.append(("add", circle(ex, 101, 9)))
            hhops.append(("add", circle(ex, 101, 9 + G)))
    head = [rot_loop(l, neck, tilt) for l in boolean(hops)]
    halo = [rot_loop(l, neck, tilt) for l in boolean(hhops)]
    parts.append((head, halo))
    face = []
    for ex in (114, 142):
        face.append(stroke([A((ex, 96), 7.5, D(25), D(155))], G + 0.5))
    face.append(stroke([A((128, 105), 8.5, D(35), D(145))], G + 0.5))
    cuts_face = [rot_loop(f, neck, tilt) for f in face]
    hp = dict(crown_bw=70, crown_tw=52, crown_h=46, corner=10, notch_r=14, notch_depth=4)
    hp.update(hat)
    if BRIM is None:
        yb = 76
        hl = cowboy_hat(128, yb, brim_hw=80, brim_rise=20, brim_w=16, **hp)
        hh = cowboy_hat(128, yb, brim_hw=80, brim_rise=20, brim_w=16, grow=G, **hp)
        band = hat_band(128, yb, hp["crown_bw"], hp["crown_tw"], hp["crown_h"])
    else:
        yb2 = 84
        fn = cowboy_hat6 if "Rr" in BRIM else cowboy_hat5 if "spike" in BRIM else (cowboy_hat4 if "rk" in BRIM else (cowboy_hat3 if "tip_dx" in BRIM else cowboy_hat2))
        hl, _ = fn(128, yb2, brim=BRIM, **hp)
        hh, _ = fn(128, yb2, brim=BRIM, grow=G, **hp)
        tm = BRIM.get("t_mid", 12)
        band = hat_band(128, yb2 - tm, hp["crown_bw"], hp["crown_tw"], hp["crown_h"], y_off=BAND_OFF)
    def place(lp):
        return rot_loop(rot_loop(lp, neck, tilt), (128, 60), hat_tilt)
    parts.append(([place(h) for h in hl], [place(h) for h in hh]))
    C = (x0 + shoulder_r, y0 + shoulder_r)
    S = tangent_arm_start(C, shoulder_r, E, W)
    for side in (0, 1):
        chain = fillet_chain([S, E, H], 24)
        arm = stroke(chain, W, "round", "flat")
        sx = S[0] + (E[0] - S[0]) * CREASE
        sy = S[1] + (E[1] - S[1]) * CREASE
        chain2 = fillet_chain([(sx, sy), E, H], 24)
        armhalo = stroke(chain2, W + 2 * G, "round", "flat")
        fx, fy = H[0] - 1, H[1] - 8
        fl = rrect(fx - fist[0] / 2, fy - fist[1] / 2, fx + fist[0] / 2, fy + fist[1] / 2, 11)
        flh = rrect(fx - fist[0] / 2 - G, fy - fist[1] / 2 - G, fx + fist[0] / 2 + G, fy + fist[1] / 2 + G, 11 + G)
        if side == 0:
            ut = spoon(fx, fy, up=112, down=4, hw=5, rx=15, ry=21, deg=-ut_deg)
        else:
            ut = fork(fx, fy, up=114, down=4, hw=5, head_w=32, tine_len=32, gapw=4.5, deg=-ut_deg)
        slits = [stroke([L((fx + 3, fy - 7.5 + 7.5 * k), (fx + fist[0] / 2 + 2, fy - 7.5 + 7.5 * k))], G - 0.5, "round", "flat") for k in range(3)]
        if side == 1:
            arm = mirror_loop(arm); armhalo = mirror_loop(armhalo)
            fl = mirror_loop(fl); flh = mirror_loop(flh)
            ut = [mirror_loop(u) for u in ut]
            slits = [mirror_loop(s) for s in slits]
        parts.append(([arm], [armhalo]))
        parts.append((ut, None))
        parts.append(([fl], [flh]))
        cuts += slits
    cuts += cuts_face + [place(band)]
    if scarf:
        # collar lines run up THROUGH the shirt's top edge (open V neckerchief)
        bot = (128, 166)
        dx, dy = -26.0, -29.0
        t = (bot[1] - SCARF_TOP) / -dy
        tl = (bot[0] + dx * t, SCARF_TOP)
        tr = (bot[0] - dx * t, SCARF_TOP)
        tri = fillet_chain([tl, bot, tr], 6)
        cuts.append(stroke(tri, G, "flat", "flat"))
    loops = build(parts, cuts)
    loops, s = centre(loops, pad=10)
    write(os.path.join(OUT, name), [(loops_to_d(loops), INK)], title="makan mana - shrug cowboy")
    return loops

if __name__ == "__main__":
    shrug("m-shrug-v5a.svg")
    shrug("m-shrug-v5b.svg", scarf=False)
