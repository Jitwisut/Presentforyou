"""Build the animated (APNG) layers for LINE cards and resize hero JPEGs to 1000x650 (LINE max 1024 px).
Run: python3 scripts/line-fx.py <project root>"""
import math, os, sys
from PIL import Image, ImageDraw, ImageFilter

ROOT = sys.argv[1]
LINE = os.path.join(ROOT, "public", "line")
SS = 3  # supersampling for smooth edges

# ---------------------------------------------------------------- heroes 1040x680 -> 1000x650
for name in os.listdir(LINE):
    if not name.endswith(".jpg"):
        continue
    p = os.path.join(LINE, name)
    im = Image.open(p).convert("RGB")
    if im.size == (1000, 650):
        continue
    s = max(1000 / im.width, 650 / im.height)
    im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    l, t = (im.width - 1000) // 2, (im.height - 650) // 2
    im.crop((l, t, l + 1000, t + 650)).save(p, quality=88, optimize=True, progressive=True)
    print("hero", name, Image.open(p).size, os.path.getsize(p))


def star(draw, cx, cy, r, color, thin=0.22):
    """4-point sparkle."""
    pts = []
    for i in range(8):
        a = math.pi / 4 * i - math.pi / 2
        rr = r if i % 2 == 0 else r * thin
        pts.append((cx + rr * math.cos(a), cy + rr * math.sin(a)))
    draw.polygon(pts, fill=color)


def save_apng(frames, path, ms, colors=96):
    # one palette shared by every frame (built from a montage), so frames can be diffed against each other
    w, h = frames[0].size
    sheet = Image.new("RGBA", (w, h * len(frames)))
    for i, fr in enumerate(frames):
        sheet.paste(fr, (0, i * h))
    pal = sheet.quantize(colors=colors, method=Image.Quantize.FASTOCTREE)
    frames = [pal.crop((0, i * h, w, (i + 1) * h)) for i in range(len(frames))]
    frames[0].save(path, save_all=True, append_images=frames[1:], duration=ms, loop=0, format="PNG", optimize=True, disposal=0, blend=0)
    print(path, os.path.getsize(path), "bytes", len(frames), "frames")


# ---------------------------------------------------------------- sparkle overlay (transparent, 20:13)
W, H, N = 500, 325, 14
# (x, y) as fractions, size, colour, phase — kept near the edges so the gift itself stays clear
SPARKS = [
    (0.08, 0.14, 17, (255, 214, 102), 0.0), (0.22, 0.07, 9, (255, 255, 255), 0.35),
    (0.90, 0.12, 15, (255, 255, 255), 0.6), (0.80, 0.26, 8, (255, 182, 207), 0.15),
    (0.06, 0.62, 10, (255, 182, 207), 0.75), (0.15, 0.86, 14, (255, 214, 102), 0.45),
    (0.93, 0.58, 12, (255, 214, 102), 0.9), (0.70, 0.90, 9, (255, 255, 255), 0.25),
    (0.36, 0.10, 7, (255, 214, 102), 0.8), (0.60, 0.06, 10, (255, 182, 207), 0.5),
]
frames = []
for f in range(N):
    big = Image.new("RGBA", (W * SS, H * SS), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    for (fx, fy, r, col, ph) in SPARKS:
        t = (f / N + ph) % 1.0
        k = max(0.0, math.sin(t * math.pi * 2))  # half the cycle visible
        if k < 0.05:
            continue
        rr = r * 2.2 * SS * (0.4 + 0.6 * k)
        a = int(255 * min(1, k * 1.3))
        cx, cy = fx * W * SS, fy * H * SS
        # soft glow + crisp star
        star(d, cx, cy, rr, col + (a,))
        star(d, cx, cy, rr * 0.45, (255, 255, 255, a))
    frames.append(big.resize((W, H), Image.LANCZOS))
save_apng(frames, os.path.join(LINE, "fx-sparkle.png"), 110, colors=64)

# ---------------------------------------------------------------- bouncing gift badge (transparent, 1:1)
S, N = 192, 12
logo = Image.open(os.path.join(ROOT, "public", "logo-mark.png")).convert("RGBA")
bb = logo.getbbox()
logo = logo.crop(bb)
frames = []
for f in range(N):
    t = f / N
    hop = abs(math.sin(t * math.pi))  # 0 on the ground, 1 at the top
    squash = 1 + 0.10 * max(0, 1 - hop * 4)  # squash only right at landing
    big = Image.new("RGBA", (S * SS, S * SS), (0, 0, 0, 0))
    d = ImageDraw.Draw(big)
    cx = S * SS / 2
    ground = S * SS * 0.90
    # shadow shrinks as it hops
    sw = S * SS * (0.30 - 0.10 * hop)
    shadow = Image.new("RGBA", big.size, (0, 0, 0, 0))
    ImageDraw.Draw(shadow).ellipse((cx - sw, ground - sw * 0.16, cx + sw, ground + sw * 0.16), fill=(59, 47, 74, 70))
    big.alpha_composite(shadow.filter(ImageFilter.GaussianBlur(4 * SS)))
    # white disc badge with the logo inside
    R = S * SS * 0.33
    cy = ground - R * squash - hop * S * SS * 0.20 - 2 * SS
    rx, ry = R * squash, R / squash
    d.ellipse((cx - rx - 4 * SS, cy - ry - 4 * SS, cx + rx + 4 * SS, cy + ry + 4 * SS), fill=(59, 47, 74, 255))
    d.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=(255, 249, 244, 255))
    lw = int(rx * 1.78)
    lh = int(lw * logo.height / logo.width / squash)
    lg = logo.resize((lw, lh), Image.LANCZOS)
    big.alpha_composite(lg, (int(cx - lw / 2), int(cy - lh / 2 + ry * 0.04)))
    frames.append(big.resize((S, S), Image.LANCZOS))
save_apng(frames, os.path.join(LINE, "fx-bounce.png"), 70, colors=160)
