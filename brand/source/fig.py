"""figure-building helpers in the Food Ritual construction style"""
import math
from geo import *

GAP = 4.0  # white separation line width

def rot_loop(loop, p, deg):
    """rotate loop about point p by deg (clockwise on screen)."""
    r = D(deg)
    moved = xform_loop(loop, tx=-p[0], ty=-p[1])
    return xform_loop(moved, rot=r, tx=p[0], ty=p[1])

def move_loop(loop, dx, dy):
    return xform_loop(loop, tx=dx, ty=dy)

def mirror_loop(loop, x=128):
    return xform_loop(loop, flipx=x)

def tomb(x0, y0, x1, y1, rb=8, rt=None):
    """tombstone: round top (semicircle) + straight sides + rounded bottom corners"""
    w = x1 - x0
    rt = rt if rt is not None else w / 2
    return rrect(x0, y0, x1, y1, (rt, rt, rb, rb))

def spoon(gx, gy, up=110, down=14, hw=4.5, rx=14, ry=20, deg=0):
    """vertical spoon gripped at (gx, gy); bowl at the top."""
    top = gy - up
    parts = [ellipse_arcs(gx, top + ry, rx, ry),
             rrect(gx - hw, top + ry, gx + hw, gy + down, hw)]
    return [rot_loop(p, (gx, gy), deg) for p in parts]

def fork(gx, gy, up=112, down=14, hw=4.5, head_w=30, tine_len=30, n=3, gapw=4.0, deg=0):
    top = gy - up
    hb = top + tine_len          # tine base
    neck = hb + 16
    parts = [rrect(gx - hw, neck - 6, gx + hw, gy + down, (0, 0, hw, hw))]
    parts.append(poly([(gx - hw, neck), (gx + hw, neck), (gx + head_w / 2, hb + 4), (gx + head_w / 2, hb - 1), (gx - head_w / 2, hb - 1), (gx - head_w / 2, hb + 4)]))
    tw = (head_w - (n - 1) * gapw) / n
    for i in range(n):
        x0 = gx - head_w / 2 + i * (tw + gapw)
        parts.append(rrect(x0, top, x0 + tw, hb + 2, (tw / 2, tw / 2, 0, 0)))
    return [rot_loop(p, (gx, gy), deg) for p in parts]

def build(parts, cuts, pad=None, size=256):
    """parts: list of (shape_loops, halo_loops or None) in back-to-front order.
    cuts: list of loops subtracted at the end (white detail lines)."""
    ops = []
    for loops, halo in parts:
        if halo:
            for h in halo:
                ops.append(("sub", h))
        for lp in loops:
            ops.append(("add", lp))
    for c in cuts:
        ops.append(("sub", c))
    return boolean(ops)

def centre(loops, size=256, pad=12, valign="center"):
    x0, y0, x1, y1 = bbox(loops)
    w, h = x1 - x0, y1 - y0
    s = min((size - 2 * pad) / w, (size - 2 * pad) / h)
    out = []
    for lp in loops:
        lp2 = xform_loop(lp, tx=-(x0 + x1) / 2, ty=-(y0 + y1) / 2)
        out.append(xform_loop(lp2, s=s, tx=size / 2, ty=size / 2))
    return out, s
