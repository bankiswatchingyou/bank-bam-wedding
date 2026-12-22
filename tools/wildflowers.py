"""Draws V4's wildflowers as SVG files in v4/img. Run: python3 tools/wildflowers.py"""
import math, os, random
OUT = os.path.join(os.path.dirname(__file__), "..", "v4", "img")
R = random.Random(27)
j = lambda a: R.uniform(-a, a)
f = lambda n: f"{n:.1f}"

ORANGE = ("#ee8a45", "#d2622a"); APRICOT = ("#f6b37c", "#e58a4c")
YELLOW = ("#f4c64f", "#dd9a2b"); VIOLET = ("#a58fd0", "#7558ab"); LILAC = ("#cbbce6", "#9d87c9")
GREENS = ["#7f9163", "#94a578", "#6d8158"]

def petal(L, W, notch=0.0):
    w = W / 2
    return (f"M0 0C{f(-w*.5)} {f(-L*.25)} {f(-w*1.25)} {f(-L*.62)} {f(-w*.72)} {f(-L*.93)}"
            f"Q{f(-w*.35)} {f(-L*1.06)} 0 {f(-L*(1-notch))}Q{f(w*.35)} {f(-L*1.06)} {f(w*.72)} {f(-L*.93)}"
            f"C{f(w*1.25)} {f(-L*.62)} {f(w*.5)} {f(-L*.25)} 0 0Z")

def rosette(r, col, n, width, notch, centre, tilt=.8):
    base, dark = col; o = [f'<g transform="scale(1 {tilt})">']
    order = list(range(n)); order = order[::2] + order[1::2]
    for i in order:
        a = 360 / n * i + j(5); L = r * (1 + j(.07)); W = r * width * (1 + j(.08))
        o.append(f'<g transform="rotate({f(a)})"><path d="{petal(L, W, notch)}" fill="{base}" fill-opacity=".93"/>'
                 f'<path d="{petal(L*.55, W*.5)}" fill="{dark}" fill-opacity=".38"/>'
                 f'<path d="M{f(-W*.1)} {f(-L*.3)}L{f(-W*.16)} {f(-L*.78)}M{f(W*.1)} {f(-L*.3)}L{f(W*.16)} {f(-L*.78)}" stroke="{dark}" stroke-opacity=".3" stroke-width=".8" fill="none"/></g>')
    c = r * .24
    o.append(f'<circle r="{f(c)}" fill="{centre[0]}"/>')
    for k in range(11):
        a, d = R.uniform(0, 6.28), c * math.sqrt(R.random())
        o.append(f'<circle cx="{f(d*math.cos(a))}" cy="{f(d*math.sin(a))}" r="{f(r*.045)}" fill="{centre[1]}"/>')
    return "".join(o) + "</g>"

def cosmos(r, col): return rosette(r, col, 8, .74, .09, YELLOW)
def daisy(r, col): return rosette(r, col, 13, .36, 0, ("#c9702f", "#8f4a1e"))
def butter(r, col): return rosette(r, col, 5, .98, .05, ("#e0912c", "#b96a1b"))

def poppy(r, col):
    b, d = col; o = []
    for a, s, c, op in [(-24, 1, d, .75), (24, 1, d, .75), (-36, .97, b, .95), (36, .97, b, .95), (0, .93, b, .95)]:
        o.append(f'<path transform="rotate({f(a+j(3))})" d="{petal(r*1.5*s, r*1.15, .04)}" fill="{c}" fill-opacity="{op}"/>')
    o.append(f'<path d="{petal(r*.7, r*.6)}" fill="{d}" fill-opacity=".45"/><path d="M{f(-r*.2)} 0Q0 {f(r*.22)} {f(r*.2)} 0Q0 {f(-r*.16)} {f(-r*.2)} 0Z" fill="{GREENS[2]}"/>')
    return "".join(o)

def lavender(r, col):
    b, d = col; o = []; n = 9
    for i in range(n):
        y = -i * r * .42; w = r * (.5 - .032 * i)
        for s in (-1, 1):
            o.append(f'<ellipse cx="{f(s*w*.75)}" cy="{f(y+j(1))}" rx="{f(w*.62)}" ry="{f(r*.25)}" transform="rotate({f(-s*32)} {f(s*w*.75)} {f(y)})" fill="{b if (i+s)%3 else d}" fill-opacity=".9"/>')
        o.append(f'<ellipse cy="{f(y-r*.16)}" rx="{f(w*.42)}" ry="{f(r*.27)}" fill="{d if i%2 else b}" fill-opacity=".85"/>')
    return "".join(o)

def bud(r, col):
    return f'<path d="{petal(r*1.5, r*.95)}" fill="{col[0]}"/><path d="{petal(r*.85, r*.95)}" fill="{GREENS[0]}"/>'

KIND = dict(cosmos=cosmos, daisy=daisy, butter=butter, poppy=poppy, lavender=lavender, bud=bud)

def stem(x0, y0, x1, y1, kind=None, r=0, col=None, bend=0, leaves=3, w=1.7):
    """Curved stem from the ground to a bloom, with slim leaves."""
    cx, cy = x0 + (x1 - x0) * .15 + bend, y0 + (y1 - y0) * .6
    g = R.choice(GREENS)
    s = [f'<path d="M{f(x0)} {f(y0)}Q{f(cx)} {f(cy)} {f(x1)} {f(y1)}" fill="none" stroke="{g}" stroke-width="{w}" stroke-linecap="round"/>']
    length = math.hypot(x1 - x0, y1 - y0)
    for i in range(leaves):
        t = .16 + .55 * (i + .5) / max(leaves, 1) + j(.04)
        px = (1-t)**2*x0 + 2*(1-t)*t*cx + t*t*x1; py = (1-t)**2*y0 + 2*(1-t)*t*cy + t*t*y1
        side = 1 if i % 2 else -1; L = min(length * .2, 46) * (1 - t * .45)
        s.append(f'<path transform="translate({f(px)} {f(py)}) rotate({f(side*(42+j(12)))})" d="{petal(L, L*.2)}" fill="{g}" fill-opacity=".85"/>')
    head = ""
    if kind:
        ang = math.degrees(math.atan2(x1 - cx, cy - y1))
        head = f'<g transform="translate({f(x1)} {f(y1)}) rotate({f(ang*.8)})">{KIND[kind](r, col)}</g>'
    return "".join(s), head

def write(name, w, h, stems):
    parts = [stem(*a, **k) for a, k in stems]
    body = "".join(p[0] for p in parts) + "".join(p[1] for p in parts)
    open(os.path.join(OUT, name), "w").write(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}">{body}</svg>\n')

S = lambda *a, **k: (a, k)
os.makedirs(OUT, exist_ok=True)

write("hero-right.svg", 440, 500, [
    S(120, 500, 66, 330, bend=8, leaves=0, w=1.2), S(400, 500, 424, 270, bend=-8, leaves=0, w=1.2),
    S(230, 500, 205, 205, "lavender", 17, VIOLET, bend=-6, leaves=2), S(262, 500, 262, 250, "lavender", 14, LILAC, leaves=2),
    S(345, 500, 392, 215, "lavender", 16, VIOLET, bend=6, leaves=2),
    S(300, 500, 312, 96, "cosmos", 50, ORANGE, bend=-14, leaves=4), S(210, 500, 138, 250, "poppy", 30, YELLOW, bend=12),
    S(330, 500, 352, 318, "daisy", 36, YELLOW, bend=-6), S(250, 500, 226, 355, "cosmos", 38, LILAC, bend=4, leaves=2),
    S(160, 500, 100, 392, "butter", 19, APRICOT, bend=6, leaves=2), S(290, 500, 290, 408, "butter", 21, ORANGE, leaves=1),
    S(385, 500, 408, 400, "poppy", 21, ORANGE, bend=-4, leaves=2), S(190, 500, 176, 430, "butter", 14, YELLOW, leaves=1),
    S(270, 500, 244, 150, "bud", 12, ORANGE, bend=-4, leaves=2)])
write("hero-left.svg", 220, 260, [
    S(60, 260, 34, 120, bend=4, leaves=0, w=1.2), S(100, 260, 118, 74, "lavender", 12, VIOLET, bend=-4, leaves=2),
    S(80, 260, 66, 88, "cosmos", 30, APRICOT, bend=8), S(120, 260, 158, 152, "poppy", 18, ORANGE, bend=-6, leaves=2),
    S(95, 260, 106, 186, "daisy", 21, YELLOW, leaves=1), S(55, 260, 26, 190, "butter", 13, VIOLET, bend=4, leaves=1)])
write("footer.svg", 360, 150, [
    S(60, 150, 40, 84, "butter", 14, YELLOW, leaves=1), S(130, 150, 116, 72, "lavender", 9, VIOLET, leaves=1),
    S(160, 150, 172, 60, "cosmos", 27, ORANGE, bend=-6, leaves=2), S(215, 150, 222, 98, "daisy", 20, YELLOW, leaves=1),
    S(245, 150, 270, 62, "poppy", 17, APRICOT, bend=-6, leaves=2), S(290, 150, 318, 94, "cosmos", 20, LILAC, bend=-4, leaves=1)])
write("posy.svg", 160, 130, [
    S(80, 128, 34, 62, "lavender", 8, VIOLET, bend=8, leaves=1), S(80, 128, 84, 40, "cosmos", 28, ORANGE, bend=-4, leaves=2),
    S(80, 128, 124, 64, "daisy", 21, YELLOW, bend=-8, leaves=1)])
write("poppy.svg", 100, 130, [S(48, 128, 40, 62, "poppy", 25, YELLOW, bend=6, leaves=2), S(52, 128, 78, 78, "bud", 9, ORANGE, bend=-4, leaves=1)])
write("cosmos.svg", 100, 130, [S(50, 128, 50, 44, "cosmos", 34, LILAC, bend=-8, leaves=3)])
