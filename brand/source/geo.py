"""geo.py - analytic 2D logo geometry (lines + circle arcs), strokes with exact
offset outlines, and exact-ish booleans via Blender's constrained Delaunay
triangulation. Output paths keep the original arcs (A commands), so the
result is clean vector geometry, not a polygon soup.

Coordinates are SVG coordinates (y down). Angles in radians; an increasing
angle moves clockwise on screen (same as SVG arc sweep-flag = 1).
Run inside Blender:  blender -b --factory-startup --python script.py
"""
import math

TAU = math.tau
D = math.radians


def pol(c, r, a):
    return (c[0] + r * math.cos(a), c[1] + r * math.sin(a))


class L:
    kind = "L"

    def __init__(s, p, q):
        s.p, s.q = tuple(p), tuple(q)

    @property
    def start(s):
        return s.p

    @property
    def end(s):
        return s.q

    def rev(s):
        return L(s.q, s.p)

    def tan0(s):
        return math.atan2(s.q[1] - s.p[1], s.q[0] - s.p[0])

    tan1 = tan0

    def offset(s, d):  # d along rot+90(tangent)
        a = s.tan0()
        nx, ny = -math.sin(a), math.cos(a)
        return L((s.p[0] + nx * d, s.p[1] + ny * d), (s.q[0] + nx * d, s.q[1] + ny * d))

    def sample(s, tol):
        return [s.p]


class A:
    kind = "A"

    def __init__(s, c, r, a0, a1):
        s.c, s.r, s.a0, s.a1 = tuple(c), float(r), float(a0), float(a1)

    @property
    def start(s):
        return pol(s.c, s.r, s.a0)

    @property
    def end(s):
        return pol(s.c, s.r, s.a1)

    @property
    def dir(s):
        return 1 if s.a1 > s.a0 else -1

    def rev(s):
        return A(s.c, s.r, s.a1, s.a0)

    def tan0(s):
        return s.a0 + s.dir * math.pi / 2

    def tan1(s):
        return s.a1 + s.dir * math.pi / 2

    def offset(s, d):
        r = s.r - s.dir * d
        if r <= 1e-6:
            raise ValueError("stroke too wide for arc radius %.2f" % s.r)
        return A(s.c, r, s.a0, s.a1)

    def sample(s, tol):
        span = abs(s.a1 - s.a0)
        step = 2 * math.acos(max(-1, 1 - tol / s.r)) if s.r > tol else span
        n = max(2, int(math.ceil(span / max(step, 1e-4))))
        n = max(n, int(math.ceil(span / D(2))))
        return [pol(s.c, s.r, s.a0 + (s.a1 - s.a0) * i / n) for i in range(n)]


# ---------------------------------------------------------------- primitives
def circle(cx, cy, r):
    return [A((cx, cy), r, 0, TAU)]


def rect(x0, y0, x1, y1):
    return [L((x0, y0), (x1, y0)), L((x1, y0), (x1, y1)), L((x1, y1), (x0, y1)), L((x0, y1), (x0, y0))]


def rrect(x0, y0, x1, y1, r):
    """rounded rect, r = number or (tl, tr, br, bl)."""
    if not isinstance(r, (tuple, list)):
        r = (r, r, r, r)
    tl, tr, br, bl = r
    segs = []

    def corner(c, rad, a0):
        if rad > 0:
            segs.append(A(c, rad, a0, a0 + math.pi / 2))

    segs.append(L((x0 + tl, y0), (x1 - tr, y0)))
    corner((x1 - tr, y0 + tr), tr, -math.pi / 2)
    segs.append(L((x1, y0 + tr), (x1, y1 - br)))
    corner((x1 - br, y1 - br), br, 0)
    segs.append(L((x1 - br, y1), (x0 + bl, y1)))
    corner((x0 + bl, y1 - bl), bl, math.pi / 2)
    segs.append(L((x0, y1 - bl), (x0, y0 + tl)))
    corner((x0 + tl, y0 + tl), tl, math.pi)
    return [s for s in segs if not (s.kind == "L" and _dist(s.p, s.q) < 1e-9)]


def poly(pts):
    pts = [tuple(p) for p in pts]
    return [L(pts[i], pts[(i + 1) % len(pts)]) for i in range(len(pts))]


def _dist(p, q):
    return math.hypot(p[0] - q[0], p[1] - q[1])


def fillet_chain(points, radii):
    """Centreline through points with tangent arcs at interior vertices.
    radii: number or list (one per interior vertex)."""
    pts = [tuple(p) for p in points]
    n = len(pts)
    if not isinstance(radii, (list, tuple)):
        radii = [radii] * (n - 2)
    segs = []
    cur = pts[0]
    for i in range(1, n - 1):
        a, b, c = pts[i - 1], pts[i], pts[i + 1]
        ux, uy = b[0] - a[0], b[1] - a[1]
        lu = math.hypot(ux, uy)
        ux, uy = ux / lu, uy / lu
        vx, vy = c[0] - b[0], c[1] - b[1]
        lv = math.hypot(vx, vy)
        vx, vy = vx / lv, vy / lv
        cross = ux * vy - uy * vx
        dot = ux * vx + uy * vy
        th = math.atan2(abs(cross), dot)
        rho = radii[i - 1]
        if rho <= 0 or th < 1e-6:
            segs.append(L(cur, b))
            cur = b
            continue
        t = rho * math.tan(th / 2)
        t1 = (b[0] - ux * t, b[1] - uy * t)
        sgn = 1 if cross > 0 else -1
        nx, ny = -uy * sgn, ux * sgn
        cc = (t1[0] + nx * rho, t1[1] + ny * rho)
        a0 = math.atan2(t1[1] - cc[1], t1[0] - cc[0])
        segs.append(L(cur, t1))
        arc = A(cc, rho, a0, a0 + sgn * th)
        segs.append(arc)
        cur = arc.end
    segs.append(L(cur, pts[-1]))
    return [s for s in segs if not (s.kind == "L" and _dist(s.start, s.end) < 1e-9)]


def stroke(path, w, cap0="round", cap1="round"):
    """Outline of a constant-width stroke along a tangent-continuous chain."""
    h = w / 2.0
    left = [s.offset(h) for s in path]
    right = [s.offset(-h) for s in path]
    out = list(left)
    e = path[-1].end
    t1 = path[-1].tan1()
    if cap1 == "round":
        out.append(A(e, h, t1 + math.pi / 2, t1 - math.pi / 2))
    else:
        out.append(L(left[-1].end, right[-1].end))
    out += [s.rev() for s in reversed(right)]
    s0 = path[0].start
    t0 = path[0].tan0()
    if cap0 == "round":
        out.append(A(s0, h, t0 - math.pi / 2, t0 - 3 * math.pi / 2))
    else:
        out.append(L(right[0].start, left[0].start))
    return out


def ring(cx, cy, R, r):
    """full annulus as a shape (list of (loop, sign))."""
    return [(circle(cx, cy, R), 1), (circle(cx, cy, r), -1)]


def transform(loop, fn_pt, scale=1.0, mirror=False):
    """apply a similarity transform (translation/rotation via fn on centres)."""
    raise NotImplementedError


def xform_loop(loop, tx=0, ty=0, s=1.0, rot=0.0, flipx=None):
    """scale about origin, rotate (radians, clockwise on screen), translate.
    flipx: mirror about vertical line x=flipx before everything."""
    cr, sr = math.cos(rot), math.sin(rot)

    def P(p):
        x, y = p
        if flipx is not None:
            x = 2 * flipx - x
        x, y = x * s, y * s
        return (x * cr - y * sr + tx, x * sr + y * cr + ty)

    out = []
    for g in loop:
        if g.kind == "L":
            out.append(L(P(g.p), P(g.q)))
        else:
            a0, a1 = g.a0, g.a1
            if flipx is not None:
                a0, a1 = math.pi - a0, math.pi - a1
            out.append(A(P(g.c), g.r * s, a0 + rot, a1 + rot))
    return out


def xform_shape(shape, **kw):
    return [(xform_loop(lp, **kw), sg) for lp, sg in shape]


# ---------------------------------------------------------------- boolean
def _area(pts):
    a = 0.0
    for i in range(len(pts)):
        x0, y0 = pts[i]
        x1, y1 = pts[(i + 1) % len(pts)]
        a += x0 * y1 - x1 * y0
    return a / 2


def boolean(ops, tol=0.004):
    """ops: list of (op, shape) with op in add/sub/int/xor; shape = list of
    (loop, sign) or a bare loop. Returns list of loops (list of segments)."""
    from mathutils import Vector
    import mathutils.geometry as G

    prims = []  # segment objects
    verts, edges, faces, edge_prim = [], [], [], []
    face_owner = []  # (shape index, sign)
    for si, (op, shape) in enumerate(ops):
        if shape and not isinstance(shape[0], tuple):
            shape = [(shape, 1)]
        for loop, sign in shape:
            pts, tags = [], []
            for seg in loop:
                pid = len(prims)
                prims.append(seg)
                for p in seg.sample(tol):
                    pts.append(p)
                    tags.append(pid)
            # drop duplicate consecutive points
            cl_p, cl_t = [], []
            for p, t in zip(pts, tags):
                if cl_p and _dist(cl_p[-1], p) < 1e-7:
                    continue
                cl_p.append(p)
                cl_t.append(t)
            if _dist(cl_p[0], cl_p[-1]) < 1e-7:
                cl_p.pop()
                cl_t.pop()
            if _area(cl_p) < 0:  # make CCW (in fed coordinates)
                cl_p = cl_p[::-1]
                # edge i goes from p[i] to p[i+1]; after reversal edge tags shift
                n = len(cl_t)
                cl_t = [cl_t[(n - 1 - i - 1) % n] for i in range(n)]
            base = len(verts)
            verts += [Vector(p) for p in cl_p]
            n = len(cl_p)
            idx = list(range(base, base + n))
            for i in range(n):
                edges.append((idx[i], idx[(i + 1) % n]))
                edge_prim.append(cl_t[i])
            faces.append(idx)
            face_owner.append((si, sign))

    vo, eo, fo, ov, oe, of = G.delaunay_2d_cdt(verts, edges, faces, 0, 1e-6, True)
    nshape = len(ops)

    def member(face_ids):
        cnt = [0] * nshape
        for f in face_ids:
            s, sg = face_owner[f]
            cnt[s] += sg
        res = False
        for si, (op, _) in enumerate(ops):
            ins = cnt[si] > 0
            if op == "add":
                res = res or ins
            elif op == "sub":
                res = res and not ins
            elif op == "int":
                res = res and ins
            elif op == "xor":
                res = res != ins
        return res

    P = [(v.x, v.y) for v in vo]
    mem = [member(of[i]) for i in range(len(fo))]
    ekey = {}
    for i, (a, b) in enumerate(eo):
        ekey[(min(a, b), max(a, b))] = i
    count = {}
    directed = []
    for fi, tri in enumerate(fo):
        if not mem[fi]:
            continue
        t = list(tri)
        if _area([P[k] for k in t]) < 0:
            t = t[::-1]
        for j in range(len(t)):
            a, b = t[j], t[(j + 1) % len(t)]
            k = (min(a, b), max(a, b))
            count[k] = count.get(k, 0) + 1
            directed.append((a, b))
    nxt = {}
    for a, b in directed:
        if count[(min(a, b), max(a, b))] == 1:
            nxt.setdefault(a, []).append(b)

    def tag_of(a, b, prev):
        ei = ekey.get((min(a, b), max(a, b)))
        cands = []
        if ei is not None:
            cands = [edge_prim[x] for x in oe[ei] if x < len(edge_prim)]
        if not cands:
            return -1
        if prev in cands:
            return prev
        # prefer a candidate the midpoint really lies on
        return cands[0]

    loops = []
    used = set()
    for a0 in list(nxt.keys()):
        while nxt.get(a0):
            seq = [a0]
            a = a0
            while True:
                b = nxt[a].pop()
                if not nxt[a]:
                    del nxt[a]
                seq.append(b)
                a = b
                if b == a0 or b not in nxt:
                    break
            loops.append(seq)
    out = []
    for seq in loops:
        if seq[0] != seq[-1] or len(seq) < 4:
            continue
        pts = seq[:-1]
        n = len(pts)
        tags = []
        prev = None
        for i in range(n):
            t = tag_of(pts[i], pts[(i + 1) % n], prev)
            tags.append(t)
            prev = t
        # rotate so that the loop starts at a tag change
        k = 0
        for i in range(n):
            if tags[i] != tags[i - 1]:
                k = i
                break
        pts = pts[k:] + pts[:k]
        tags = tags[k:] + tags[:k]
        runs = []
        i = 0
        while i < n:
            j = i
            while j + 1 < n and tags[j + 1] == tags[i]:
                j += 1
            runs.append((tags[i], [P[x] for x in pts[i:j + 2]] if j + 2 <= n else [P[x] for x in pts[i:]] + [P[pts[0]]]))
            i = j + 1
        segs = []
        for t, rp in runs:
            prim = prims[t] if t >= 0 else None
            if prim is None or prim.kind == "L" or len(rp) < 2:
                segs.append(L(rp[0], rp[-1]))
                continue
            c, r = prim.c, prim.r
            ang = [math.atan2(p[1] - c[1], p[0] - c[0]) for p in rp]
            span = 0.0
            for q in range(1, len(ang)):
                d = ang[q] - ang[q - 1]
                while d > math.pi:
                    d -= TAU
                while d < -math.pi:
                    d += TAU
                span += d
            segs.append(A(c, r, ang[0], ang[0] + span))
        out.append(segs)
    return out


# ---------------------------------------------------------------- svg out
def fmt(v):
    s = "%.2f" % v
    s = s.rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def loops_to_d(loops):
    parts = []
    for lp in loops:
        if not lp:
            continue
        p0 = lp[0].start
        d = ["M%s %s" % (fmt(p0[0]), fmt(p0[1]))]
        for g in lp:
            if g.kind == "L":
                d.append("L%s %s" % (fmt(g.q[0]), fmt(g.q[1])))
            else:
                span = g.a1 - g.a0
                pieces = 1 if abs(span) < TAU * 0.98 else 2
                for k in range(pieces):
                    b0 = g.a0 + span * k / pieces
                    b1 = g.a0 + span * (k + 1) / pieces
                    e = pol(g.c, g.r, b1)
                    large = 1 if abs(b1 - b0) > math.pi else 0
                    sweep = 1 if b1 > b0 else 0
                    d.append("A%s %s 0 %d %d %s %s" % (fmt(g.r), fmt(g.r), large, sweep, fmt(e[0]), fmt(e[1])))
        d.append("Z")
        parts.append("".join(d))
    return "".join(parts)


def svg_doc(layers, w=256, h=256, title="logo", bg=None):
    """layers: list of (d, fill)."""
    out = ['<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 %s %s" width="%s" height="%s" role="img" aria-labelledby="t">' % (fmt(w), fmt(h), fmt(w), fmt(h)),
           '<title id="t">%s</title>' % title]
    if bg:
        out.append('<rect width="%s" height="%s" fill="%s"/>' % (fmt(w), fmt(h), bg))
    for d, fill in layers:
        out.append('<path fill="%s" fill-rule="evenodd" d="%s"/>' % (fill, d))
    out.append("</svg>")
    return "\n".join(out) + "\n"


def write(path, layers, **kw):
    with open(path, "w", encoding="utf-8") as f:
        f.write(svg_doc(layers, **kw))
    print("wrote", path)


def bbox(loops):
    xs, ys = [], []
    for lp in loops:
        for g in lp:
            for p in g.sample(0.05):
                xs.append(p[0])
                ys.append(p[1])
    return min(xs), min(ys), max(xs), max(ys)


# ---------------------------------------------------------------- extra shapes
def taper(P0, r0, P1, r1):
    """capsule between circle (P0,r0) and circle (P1,r1) with exact external tangents."""
    d = _dist(P0, P1)
    th = math.atan2(P1[1] - P0[1], P1[0] - P0[0])
    phi = math.asin((r0 - r1) / d)
    k = math.pi / 2 - phi
    tip = A(P1, r1, th - k, th + k)
    p_lo0 = pol(P0, r0, th + k)
    base = A(P0, r0, th + k, th + TAU - k)
    return [tip, L(tip.end, p_lo0), base, L(base.end, tip.start)]


def tangent_drop(c, R, tip):
    """teardrop: circle (c,R) with tangent lines to a point tip."""
    d = _dist(c, tip)
    th = math.atan2(tip[1] - c[1], tip[0] - c[0])
    k = math.acos(R / d)
    arc = A(c, R, th + k, th + TAU - k)
    return [L(tip, arc.start), arc, L(arc.end, tip)]


def fillet_patch(corner, d1, d2, rho):
    """fill a concave corner between edges leaving `corner` along unit d1 and d2."""
    def nz(v):
        l = math.hypot(*v)
        return (v[0] / l, v[1] / l)
    d1, d2 = nz(d1), nz(d2)
    th = math.acos(max(-1, min(1, d1[0] * d2[0] + d1[1] * d2[1])))
    t = rho / math.tan(th / 2)
    t1 = (corner[0] + d1[0] * t, corner[1] + d1[1] * t)
    t2 = (corner[0] + d2[0] * t, corner[1] + d2[1] * t)
    b = nz((d1[0] + d2[0], d1[1] + d2[1]))
    h = rho / math.sin(th / 2)
    c = (corner[0] + b[0] * h, corner[1] + b[1] * h)
    a1 = math.atan2(t1[1] - c[1], t1[0] - c[0])
    a2 = math.atan2(t2[1] - c[1], t2[0] - c[0])
    dd = a2 - a1
    while dd > math.pi:
        dd -= TAU
    while dd < -math.pi:
        dd += TAU
    return [L(corner, t1), A(c, rho, a1, a1 + dd), L(t2, corner)]


def ellipse_arcs(cx, cy, rx, ry, k=0.5):
    """4-arc oval approximation (two radii), rx>ry or ry>rx."""
    # classic 4-centre oval
    import math as m
    if ry >= rx:
        # tall oval: big arcs on left/right? use small arcs at top/bottom
        a, b = ry, rx
        tall = True
    else:
        a, b = rx, ry
        tall = False
    # centres on major axis at distance e from centre, on minor axis at distance f
    r1 = b * b / a * 1.0 + (a - b) * k * 0.0  # small radius at major ends
    r1 = b * (1 - k) + b * b / a * k
    # big radius r2 chosen so arcs meet tangentially
    # solve: centre1 at (a - r1, 0), centre2 at (0, -(r2 - b)); dist = r2 - r1
    # (a-r1)^2 + (r2-b)^2 = (r2-r1)^2 -> r2 = ((a-r1)^2 + b^2 - r1^2) / (2(b - r1))
    r2 = ((a - r1) ** 2 + b * b - r1 * r1) / (2 * (b - r1))
    c1 = (a - r1, 0.0)
    c2 = (0.0, -(r2 - b))
    ang = m.atan2(c1[1] - c2[1], c1[0] - c2[0])  # direction from c2 to c1 (lower-right)
    # quadrant joints
    segs = []
    # arcs in local coords (major along x), then rotate if tall
    def P(p):
        if tall:
            return (cx + p[1], cy + p[0]) if False else (cx - p[1], cy + p[0])
        return (cx + p[0], cy + p[1])
    # right small arc from -ang' to ang'
    al = m.atan2(-(c2[1] - c1[1]) * -1, 0)
    t = abs(ang)
    pieces = [
        ((a - r1, 0.0), r1, -t, t),
        ((0.0, -(r2 - b)), r2, t, m.pi - t),
        ((-(a - r1), 0.0), r1, m.pi - t, m.pi + t),
        ((0.0, (r2 - b)), r2, m.pi + t, 2 * m.pi - t),
    ]
    out = []
    for c, r, a0, a1 in pieces:
        if tall:
            cc = (cx - c[1], cy + c[0])
            out.append(A(cc, r, a0 + m.pi / 2, a1 + m.pi / 2))
        else:
            out.append(A((cx + c[0], cy + c[1]), r, a0, a1))
    return out


def rpoly(points, r):
    """convex polygon with all corners rounded by r (exact arcs)."""
    pts = [tuple(p) for p in points]
    n = len(pts)
    sgn = 1 if _area(pts) > 0 else -1
    lines = []
    for i in range(n):
        p, q = pts[i], pts[(i + 1) % n]
        dx, dy = q[0] - p[0], q[1] - p[1]
        l = math.hypot(dx, dy)
        # inward normal: for positive area (clockwise on screen) inward is rot+90
        nx, ny = -dy / l * sgn, dx / l * sgn
        lines.append(((p[0] + nx * r, p[1] + ny * r), (dx / l, dy / l)))
    sh = []
    for i in range(n):
        (p1, d1), (p2, d2) = lines[i - 1], lines[i]
        den = d1[0] * d2[1] - d1[1] * d2[0]
        t = ((p2[0] - p1[0]) * d2[1] - (p2[1] - p1[1]) * d2[0]) / den
        sh.append((p1[0] + d1[0] * t, p1[1] + d1[1] * t))
    ops = [("add", poly(sh))]
    for i in range(n):
        ops.append(("add", stroke([L(sh[i], sh[(i + 1) % n])], 2 * r)))
    return boolean(ops)[0]
