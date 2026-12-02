import math
from fig import *

def cowboy_hat(cx, yb, brim_hw=80, brim_rise=20, brim_w=16, crown_bw=70, crown_tw=52, crown_h=46, corner=10, notch_r=14, notch_depth=4, grow=0.0):
    G2 = grow
    chain = fillet_chain([(cx - brim_hw, yb - brim_rise), (cx - brim_hw * 0.6, yb), (cx + brim_hw * 0.6, yb), (cx + brim_hw, yb - brim_rise)], 26)
    brim = stroke(chain, brim_w + 2 * G2)
    top = yb - crown_h
    trap = [(cx - crown_bw / 2 - G2, yb + 2), (cx - crown_tw / 2 - G2, top - G2), (cx + crown_tw / 2 + G2, top - G2), (cx + crown_bw / 2 + G2, yb + 2)]
    crown = rpoly(trap, corner + G2)
    ny = top - notch_r + notch_depth
    crown = boolean([("add", crown), ("sub", circle(cx, ny - G2 * 0, notch_r - G2))])
    return [brim] + crown

def hat_band(cx, yb, crown_bw, crown_tw, crown_h, y_off=12, G=4.0):
    y = yb - y_off
    t = (yb - y) / crown_h
    hw = crown_bw / 2 + (crown_tw / 2 - crown_bw / 2) * t
    return stroke([L((cx - hw - 3, y), (cx + hw + 3, y))], G, "flat", "flat")


def brim2(cx, y_bottom, t_mid=12, Rb=130, Rt=86, r_tip=11, grow=0.0):
    """cowboy brim: thin in the middle, flaring into rolled-up lobes with tangent round tips.
    bottom edge = big circle B, top edge = smaller circle T (inside B); tip circle tangent to both."""
    cB = (cx, y_bottom - Rb)
    cT = (cx, y_bottom - t_mid - Rt)
    a, b = Rb - r_tip, Rt + r_tip
    yB0, yT0 = cB[1], cT[1]
    y = ((a * a - b * b) / (yT0 - yB0) + yB0 + yT0) / 2
    x = math.sqrt(a * a - (y - yB0) ** 2)
    ops = [("add", circle(cB[0], cB[1], Rb + grow)), ("sub", circle(cT[0], cT[1], Rt - grow))]
    big = 600
    ops.append(("sub", rect(cx - big, y - big, cx + big, y - grow)))   # drop the upper ring
    tips = []
    for s in (-1, 1):
        c = (cx + s * x, y)
        pB = (cB[0] + (c[0] - cB[0]) * Rb / a, cB[1] + (c[1] - cB[1]) * Rb / a)
        pT = (cT[0] + (c[0] - cT[0]) * Rt / b, cT[1] + (c[1] - cT[1]) * Rt / b)
        dx, dy = pT[0] - pB[0], pT[1] - pB[1]
        l = math.hypot(dx, dy)
        dx, dy = dx / l, dy / l
        nx, ny = -dy, dx
        mid = (cx, y_bottom)
        if (mid[0] - pB[0]) * nx + (mid[1] - pB[1]) * ny > 0:
            nx, ny = -nx, -ny
        o = (pB[0] + nx * grow, pB[1] + ny * grow)
        q = (pT[0] + nx * grow, pT[1] + ny * grow)
        ops.append(("sub", poly([(o[0] - dx * big, o[1] - dy * big), (q[0] + dx * big, q[1] + dy * big),
                                 (q[0] + dx * big + nx * big, q[1] + dy * big + ny * big), (o[0] - dx * big + nx * big, o[1] - dy * big + ny * big)])))
        tips.append(c)
    for c in tips:
        ops.append(("add", circle(c[0], c[1], r_tip + grow)))
    return boolean(ops), tips, (cT, Rt)


def cowboy_hat2(cx, y_bottom, brim=dict(), crown_bw=70, crown_tw=52, crown_h=46, corner=10, notch_r=14, notch_depth=4, grow=0.0):
    bp = dict(t_mid=12, Rb=130, Rt=86, r_tip=11)
    bp.update(brim)
    bl, tips, top = brim2(cx, y_bottom, grow=grow, **bp)
    G2 = grow
    base = y_bottom - bp["t_mid"] / 2
    top_y = y_bottom - bp["t_mid"] - crown_h
    trap = [(cx - crown_bw / 2 - G2, base), (cx - crown_tw / 2 - G2, top_y - G2), (cx + crown_tw / 2 + G2, top_y - G2), (cx + crown_bw / 2 + G2, base)]
    crown = rpoly(trap, corner + G2)
    ny = top_y - notch_r + notch_depth
    crown = boolean([("add", crown), ("sub", circle(cx, ny, notch_r - G2))])
    return bl + crown, tips


def _circ_int(c1, r1, c2, r2):
    dx, dy = c2[0] - c1[0], c2[1] - c1[1]
    d = math.hypot(dx, dy)
    a = (r1 * r1 - r2 * r2 + d * d) / (2 * d)
    h = math.sqrt(max(0.0, r1 * r1 - a * a))
    mx, my = c1[0] + dx * a / d, c1[1] + dy * a / d
    return (mx - dy * h / d, my + dx * h / d), (mx + dy * h / d, my - dx * h / d)


def brim3(cx, y_bottom, t_mid=12, Rb=130, Rt=86, tip_dx=90, rc=30, grow=0.0):
    """flared brim with SHARP upturned tips: bottom edge B, top edge T,
    each horn's inner edge = circle C tangent to T and passing through the tip on B."""
    cB = (cx, y_bottom - Rb)
    cT = (cx, y_bottom - t_mid - Rt)
    ops = [("add", circle(cB[0], cB[1], Rb + grow)), ("sub", circle(cT[0], cT[1], Rt - grow))]
    ytip = None
    cs = []
    for s in (-1, 1):
        px = cx + s * tip_dx
        py = cB[1] + math.sqrt(Rb * Rb - tip_dx * tip_dx)
        ytip = py
        i1, i2 = _circ_int(cT, Rt + rc, (px, py), rc)
        # pick the centre that sits above/inside the horn (smaller y)
        c = i1 if i1[1] < i2[1] else i2
        cs.append(c)
    big = 600
    ops.append(("sub", rect(cx - big, ytip - big, cx + big, ytip - grow * 0.0)))
    for c in cs:
        ops.append(("sub", circle(c[0], c[1], rc - grow)))
    return boolean(ops), ytip


def cowboy_hat3(cx, y_bottom, brim=dict(), crown_bw=70, crown_tw=52, crown_h=46, corner=10, notch_r=14, notch_depth=4, grow=0.0):
    bp = dict(t_mid=12, Rb=130, Rt=86, tip_dx=90, rc=30)
    bp.update(brim)
    bl, ytip = brim3(cx, y_bottom, grow=grow, **bp)
    G2 = grow
    base = y_bottom - bp["t_mid"] / 2
    top_y = y_bottom - bp["t_mid"] - crown_h
    trap = [(cx - crown_bw / 2 - G2, base), (cx - crown_tw / 2 - G2, top_y - G2), (cx + crown_tw / 2 + G2, top_y - G2), (cx + crown_bw / 2 + G2, base)]
    crown = rpoly(trap, corner + G2)
    ny = top_y - notch_r + notch_depth
    crown = boolean([("add", crown), ("sub", circle(cx, ny, notch_r - G2))])
    return bl + crown, ytip


def brim4(cx, y_bottom, t_mid=12, Rb=130, Rt=86, tip_dx=92, rk=200, grow=0.0):
    """flared brim with SHARP upturned tips.
    bottom edge = circle B; top edge = circle T in the middle, then on each side a flatter
    circle K (T internally tangent to K at junction J) that carries the inner edge out to a
    sharp tip P on B."""
    cB = (cx, y_bottom - Rb)
    cT = (cx, y_bottom - t_mid - Rt)
    big = 600
    ops = [("add", circle(cB[0], cB[1], Rb + grow)), ("sub", circle(cT[0], cT[1], Rt - grow))]
    ytip = None
    info = []
    for s in (-1, 1):
        P = (cx + s * tip_dx, cB[1] + math.sqrt(Rb * Rb - tip_dx * tip_dx))
        ytip = P[1]
        v = (P[0] - cT[0], P[1] - cT[1])
        lv = math.hypot(*v)
        k = (rk * rk - (rk - Rt) ** 2 - lv * lv) / (2 * (rk - Rt))
        th_v = math.atan2(v[1], v[0])
        dth = math.acos(max(-1, min(1, k / lv)))
        best = None
        for th in (th_v + dth, th_v - dth):
            u = (math.cos(th), math.sin(th))
            J = (cT[0] + Rt * u[0], cT[1] + Rt * u[1])
            if J[1] > P[1] and (J[0] - cx) * s > 0:  # below the tip, on this side
                if best is None or J[1] < best[1][1]:
                    best = (u, J)
        u, J = best
        cK = (cT[0] - (rk - Rt) * u[0], cT[1] - (rk - Rt) * u[1])
        if s < 0:
            half = rect(cx - big, -big, J[0], big)
        else:
            half = rect(J[0], -big, cx + big, big)
        kpart = boolean([("add", circle(cK[0], cK[1], rk - grow)), ("int", half)])
        for lp in kpart:
            ops.append(("sub", lp))
        info.append((P, J))
    ops.append(("sub", rect(cx - big, ytip - big, cx + big, ytip - grow)))
    return boolean(ops), info


def cowboy_hat4(cx, y_bottom, brim=dict(), crown_bw=70, crown_tw=52, crown_h=46, corner=10, notch_r=14, notch_depth=4, grow=0.0):
    bp = dict(t_mid=12, Rb=130, Rt=86, tip_dx=92, rk=200)
    bp.update(brim)
    bl, info = brim4(cx, y_bottom, grow=grow, **bp)
    G2 = grow
    base = y_bottom - bp["t_mid"] / 2
    top_y = y_bottom - bp["t_mid"] - crown_h
    trap = [(cx - crown_bw / 2 - G2, base), (cx - crown_tw / 2 - G2, top_y - G2), (cx + crown_tw / 2 + G2, top_y - G2), (cx + crown_bw / 2 + G2, base)]
    crown = rpoly(trap, corner + G2)
    ny = top_y - notch_r + notch_depth
    crown = boolean([("add", crown), ("sub", circle(cx, ny, notch_r - G2))])
    return bl + crown, info


def brim5(cx, y_bottom, t_mid=12, Rb=130, Rt=86, r_tip=11, spike=20, curl=12, grow=0.0):
    """rolled brim (thin middle, flared lobes) ending in SHARP points: each lobe's tangent
    tip circle is extended by straight tangents to a point, aimed along the lobe and curled inward."""
    cB = (cx, y_bottom - Rb)
    cT = (cx, y_bottom - t_mid - Rt)
    a, b = Rb - r_tip, Rt + r_tip
    yB0, yT0 = cB[1], cT[1]
    y = ((a * a - b * b) / (yT0 - yB0) + yB0 + yT0) / 2
    x = math.sqrt(a * a - (y - yB0) ** 2)
    ops = [("add", circle(cB[0], cB[1], Rb + grow)), ("sub", circle(cT[0], cT[1], Rt - grow))]
    big = 600
    ops.append(("sub", rect(cx - big, y - big, cx + big, y - grow)))
    drops = []
    for s in (-1, 1):
        c = (cx + s * x, y)
        pB = (cB[0] + (c[0] - cB[0]) * Rb / a, cB[1] + (c[1] - cB[1]) * Rb / a)
        pT = (cT[0] + (c[0] - cT[0]) * Rt / b, cT[1] + (c[1] - cT[1]) * Rt / b)
        dx, dy = pT[0] - pB[0], pT[1] - pB[1]
        l = math.hypot(dx, dy)
        dx, dy = dx / l, dy / l
        nx, ny = -dy, dx
        mid = (cx, y_bottom)
        if (mid[0] - pB[0]) * nx + (mid[1] - pB[1]) * ny > 0:
            nx, ny = -nx, -ny
        o = (pB[0] + nx * grow, pB[1] + ny * grow)
        q = (pT[0] + nx * grow, pT[1] + ny * grow)
        ops.append(("sub", poly([(o[0] - dx * big, o[1] - dy * big), (q[0] + dx * big, q[1] + dy * big),
                                 (q[0] + dx * big + nx * big, q[1] + dy * big + ny * big), (o[0] - dx * big + nx * big, o[1] - dy * big + ny * big)])))
        # spike direction: outward normal of the chord, curled toward the centre by `curl` degrees
        ang = D(-90) + s * D(curl)   # curl = outward lean from vertical
        L = r_tip + spike + grow * 1.6
        P = (c[0] + math.cos(ang) * L, c[1] + math.sin(ang) * L)
        drops.append(tangent_drop(c, r_tip + grow, P))
    for d in drops:
        ops.append(("add", d))
    return boolean(ops)


def cowboy_hat5(cx, y_bottom, brim=dict(), crown_bw=70, crown_tw=52, crown_h=46, corner=10, notch_r=14, notch_depth=4, grow=0.0):
    bp = dict(t_mid=12, Rb=130, Rt=86, r_tip=11, spike=20, curl=12)
    bp.update(brim)
    bl = brim5(cx, y_bottom, grow=grow, **bp)
    G2 = grow
    base = y_bottom - bp["t_mid"] / 2
    top_y = y_bottom - bp["t_mid"] - crown_h
    trap = [(cx - crown_bw / 2 - G2, base), (cx - crown_tw / 2 - G2, top_y - G2), (cx + crown_tw / 2 + G2, top_y - G2), (cx + crown_bw / 2 + G2, base)]
    crown = rpoly(trap, corner + G2)
    ny = top_y - notch_r + notch_depth
    crown = boolean([("add", crown), ("sub", circle(cx, ny, notch_r - G2))])
    return bl + crown, None


def brim6(cx, y_bottom, t_mid=12, tip_dx=96, tip_rise=44, Rt=80, Rr=60, grow=0.0):
    """brim with a thin middle, flared lobes and SHARP flicked tips, all circle arcs:
    bottom edge B passes through the tip P; top edge = T (steep) flowing through an
    inflection into R (reverse curve) that sweeps out to P."""
    Rb = (tip_dx ** 2 + tip_rise ** 2) / (2 * tip_rise)
    cB = (cx, y_bottom - Rb)
    cT = (cx, y_bottom - t_mid - Rt)
    big = 600
    ops = [("add", circle(cB[0], cB[1], Rb + grow)), ("sub", circle(cT[0], cT[1], Rt - grow))]
    for s in (-1, 1):
        P = (cx + s * tip_dx, y_bottom - tip_rise)
        v = (P[0] - cT[0], P[1] - cT[1])
        lv = math.hypot(*v)
        k = ((Rt + Rr) ** 2 + lv * lv - Rr * Rr) / (2 * (Rt + Rr))
        th_v = math.atan2(v[1], v[0])
        dth = math.acos(max(-1, min(1, k / lv)))
        best = None
        for th in (th_v + dth, th_v - dth):
            u = (math.cos(th), math.sin(th))
            J = (cT[0] + Rt * u[0], cT[1] + Rt * u[1])
            cRc = (cT[0] + (Rt + Rr) * u[0], cT[1] + (Rt + Rr) * u[1])
            # valid: junction below the tip, between tip and centre, and R's centre OUTSIDE the tip
            if J[1] > P[1] and (J[0] - cx) * s > 0 and (J[0] - P[0]) * s < 0 and (cRc[0] - P[0]) * s > 0:
                best = (u, J)
        if best is None:
            raise ValueError("no valid brim tip for these parameters (raise Rr)")
        u, J = best
        cR = (cT[0] + (Rt + Rr) * u[0], cT[1] + (Rt + Rr) * u[1])
        zone = rect(cx - big, -big, J[0], big) if s < 0 else rect(J[0], -big, cx + big, big)
        cut = boolean([("add", zone), ("sub", circle(cR[0], cR[1], Rr + grow))])
        for lp in cut:
            ops.append(("sub", lp))
    # drop the upper ring of B above the tips
    ops.append(("sub", rect(cx - big, y_bottom - tip_rise - big, cx + big, y_bottom - tip_rise - grow - 0.01)))
    return boolean(ops)


def cowboy_hat6(cx, y_bottom, brim=dict(), crown_bw=70, crown_tw=52, crown_h=46, corner=10, notch_r=14, notch_depth=4, grow=0.0):
    bp = dict(t_mid=12, tip_dx=96, tip_rise=44, Rt=80, Rr=60)
    bp.update(brim)
    bl = brim6(cx, y_bottom, grow=grow, **bp)
    G2 = grow
    base = y_bottom - bp["t_mid"] / 2
    top_y = y_bottom - bp["t_mid"] - crown_h
    trap = [(cx - crown_bw / 2 - G2, base), (cx - crown_tw / 2 - G2, top_y - G2), (cx + crown_tw / 2 + G2, top_y - G2), (cx + crown_bw / 2 + G2, base)]
    crown = rpoly(trap, corner + G2)
    ny = top_y - notch_r + notch_depth
    crown = boolean([("add", crown), ("sub", circle(cx, ny, notch_r - G2))])
    return bl + crown, None
