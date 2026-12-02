import sys, os, json, math
sys.path.insert(0, r"C:\Users\irfan\AppData\Local\Temp\claude\87573f3ee09a0e8e\7de37c5e-c162-487e-9d45-6c0ce2cba60e\scratchpad\mm")
import gen_shrug4 as g
from geo import *
FIN = r"C:\Users\irfan\AppData\Local\Temp\claude\87573f3ee09a0e8e\7de37c5e-c162-487e-9d45-6c0ce2cba60e\scratchpad\mm\final"
g.CREASE = 0.2
g.SCARF_TOP = 129.0
g.BRIM = dict(t_mid=12, tip_dx=98, tip_rise=56, Rt=70, Rr=84)
loops = g.shrug("mm-mascot.svg", belly=(250, 56, 0), W=29, shoulder_r=30, E=(62, 212))

def bb(lp):
    return bbox([lp])

# neckerchief = the island triangle on the chest
cands = []
for i, lp in enumerate(loops):
    x0, y0, x1, y1 = bb(lp)
    cx, cy, w, h = (x0 + x1) / 2, (y0 + y1) / 2, x1 - x0, y1 - y0
    if abs(cx - 128) < 10 and cy > 128 and 25 < w < 75 and 15 < h < 55:
        cands.append((i, w, h, cy))
print("scarf candidates", cands)
assert len(cands) == 1, cands
si = cands[0][0]
ink = [lp for i, lp in enumerate(loops) if i != si]
acc = [loops[si]]
json.dump({"ink": loops_to_d(ink), "accent": loops_to_d(acc)}, open(os.path.join(FIN, "mascot.json"), "w"))

# small icon: head + ears + hat (+ face) only
keep, faces = [], []
for lp in loops:
    x0, y0, x1, y1 = bb(lp)
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    if 60 < cx < 196 and y1 < 132 + 1e-6 and y0 < 125:
        keep.append(lp)
X0, Y0, X1, Y1 = bbox(keep)
# face holes = small loops fully inside the head region below the brim
def is_face(lp):
    x0, y0, x1, y1 = bb(lp)
    return (x1 - x0) < 30 and (y1 - y0) < 20 and y0 > Y0 + (Y1 - Y0) * 0.45
noface = [lp for lp in keep if not is_face(lp)]
print("icon loops", len(keep), "without face", len(noface))
def fit(lps, pad):
    x0, y0, x1, y1 = bbox(lps)
    s = min((256 - 2 * pad) / (x1 - x0), (256 - 2 * pad) / (y1 - y0))
    out = []
    for lp in lps:
        l2 = xform_loop(lp, tx=-(x0 + x1) / 2, ty=-(y0 + y1) / 2)
        out.append(xform_loop(l2, s=s, tx=128, ty=128 + 2))
    return out
json.dump({"face": loops_to_d(fit(keep, 14)), "noface": loops_to_d(fit(noface, 10))}, open(os.path.join(FIN, "icon.json"), "w"))
print("masters written")
