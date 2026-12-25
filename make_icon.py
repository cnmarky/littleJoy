#!/usr/bin/env python3
"""Generate a crisp pixel-art 小柒 macOS .icns icon with zero external deps."""
import os
import struct
import subprocess
import tempfile
import zlib

# Exact symmetrical 16x16 sprite of 小柒 from Resources/girl-pet.js (HEAD_HAPPY + BODY_WAVE)
GIRL_SPRITE = [
    "......hhhh......",
    ".....hHHHHh.....",
    "....bbhBBhbb....",
    "...hHhhhhhhHh...",
    "..hHhhhhhhhhHh..",
    "..hhHsshhssHhh..",
    "..hhsesssseshh..",
    "..hhcsssssschh..",
    "..hhcssmmsschh..",
    "...hSSSSSSSSh...",
    "..s..ddwwdd..s..",
    "..ssddddddddss..",
    "....ddpddpdd....",
    "....DDDDDDDD....",
    ".....DD..DD.....",
    ".....ff..ff.....",
]

PALETTE = {
    "h": (91, 58, 41),      # #5b3a29 warm brown hair
    "H": (122, 80, 56),     # #7a5038 hair highlight
    "b": (255, 111, 156),   # #ff6f9c pink hairbow
    "B": (255, 179, 201),   # #ffb3c9 bow highlight
    "s": (255, 227, 209),   # #ffe3d1 fair warm skin
    "S": (245, 204, 179),   # #f5ccb3 chin shade
    "c": (255, 159, 187),   # #ff9fbb soft rosy cheek
    "e": (35, 25, 23),      # #231917 crisp dark eyes
    "w": (255, 255, 255),   # #ffffff collar
    "d": (255, 112, 157),   # #ff709d strawberry pink dress
    "D": (230, 80, 130),    # #e65082 dress hem shade
    "p": (255, 209, 224),   # #ffd1e0 dress highlight
    "m": (217, 83, 111),    # #d9536f tiny smile mouth
    "f": (107, 66, 50),     # #6b4232 little brown shoes
}

# Soft warm strawberry-cream macOS Big Sur+ squircle gradient
BG_TOP = (255, 245, 248)      # airy blush cream
BG_BOTTOM = (255, 214, 228)   # soft sakura milk
GLOW_CENTER = (255, 255, 255) # gentle halo behind 小柒
GROUND_SHADOW = (165, 88, 115, 58)
SPARKLE_COLOR = (255, 209, 102)


def write_png(path, width, height, rgba_rows):
    def chunk(ctype, data):
        c = ctype + data
        return struct.pack(">I", len(data)) + c + struct.pack(">I", zlib.crc32(c) & 0xFFFFFFFF)

    raw = b"".join(b"\x00" + row for row in rgba_rows)
    ihdr = struct.pack(">IIBBBBB", width, height, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    with open(path, "wb") as f:
        f.write(png)


def render_icon(size):
    rows = []
    pad = size * 0.08
    inner_min = pad
    inner_max = size - pad
    radius = size * 0.22

    grid_w = len(GIRL_SPRITE[0])
    grid_h = len(GIRL_SPRITE)

    # Size sprite generously inside the rounded square
    cell = (size * 0.62) / max(grid_w, grid_h)
    ox = (size - grid_w * cell) / 2.0
    oy = (size - grid_h * cell) / 2.0 - size * 0.01

    shadow_cx = size / 2.0
    shadow_cy = oy + grid_h * cell + size * 0.012
    shadow_rx = size * 0.19
    shadow_ry = size * 0.032

    glow_cx = size / 2.0
    glow_cy = size * 0.45
    glow_r = size * 0.36

    # Two cute tiny pixel sparkles in upper corners
    sp_unit = max(1, int(round(size / 42)))
    sparkles = [
        (int(size * 0.20), int(size * 0.24)),
        (int(size * 0.78), int(size * 0.22)),
    ]

    for y in range(size):
        row = bytearray(size * 4)
        t = y / max(1, size - 1)
        base_r = BG_TOP[0] * (1 - t) + BG_BOTTOM[0] * t
        base_g = BG_TOP[1] * (1 - t) + BG_BOTTOM[1] * t
        base_b = BG_TOP[2] * (1 - t) + BG_BOTTOM[2] * t

        for x in range(size):
            # Rounded square mask (macOS Big Sur+ icon shape)
            dx = max(inner_min + radius - x, 0, x - (inner_max - radius))
            dy = max(inner_min + radius - y, 0, y - (inner_max - radius))
            dist = (dx * dx + dy * dy) ** 0.5
            if dist > radius + 0.5:
                continue
            alpha = 255 if dist <= radius - 0.5 else int(255 * (radius + 0.5 - dist))

            # Soft radial halo behind 小柒
            gd = ((x - glow_cx) ** 2 + (y - glow_cy) ** 2) ** 0.5
            ga = max(0.0, 1.0 - gd / glow_r) * 0.42
            r = int(base_r * (1 - ga) + GLOW_CENTER[0] * ga)
            g = int(base_g * (1 - ga) + GLOW_CENTER[1] * ga)
            b = int(base_b * (1 - ga) + GLOW_CENTER[2] * ga)

            # Subtle inner light border for crispness on dark & light docks
            if radius - 2.0 <= dist <= radius + 0.2 and size >= 64:
                r = int(r * 0.90 + 255 * 0.10)
                g = int(g * 0.90 + 255 * 0.10)
                b = int(b * 0.90 + 255 * 0.10)

            # Ground shadow ellipse
            sdx = (x - shadow_cx) / shadow_rx
            sdy = (y - shadow_cy) / shadow_ry
            if sdx * sdx + sdy * sdy <= 1.0:
                sa = GROUND_SHADOW[3] / 255.0 * (1.0 - (sdx * sdx + sdy * sdy) * 0.5)
                r = int(r * (1 - sa) + GROUND_SHADOW[0] * sa)
                g = int(g * (1 - sa) + GROUND_SHADOW[1] * sa)
                b = int(b * (1 - sa) + GROUND_SHADOW[2] * sa)

            # Tiny pixel cross sparkles (only on 64px+ icons so tiny icons stay sharp)
            if size >= 64:
                for sx, sy in sparkles:
                    if (abs(x - sx) <= sp_unit and abs(y - sy) <= sp_unit * 0.35) or (
                        abs(y - sy) <= sp_unit and abs(x - sx) <= sp_unit * 0.35
                    ):
                        r, g, b = SPARKLE_COLOR

            # Pixel sprite of 小柒
            gx = int((x - ox) // cell)
            gy = int((y - oy) // cell)
            if 0 <= gx < grid_w and 0 <= gy < grid_h:
                ch = GIRL_SPRITE[gy][gx]
                if ch in PALETTE:
                    r, g, b = PALETTE[ch]

            idx = x * 4
            row[idx] = r
            row[idx + 1] = g
            row[idx + 2] = b
            row[idx + 3] = alpha
        rows.append(bytes(row))
    return rows


def main():
    out_icns = "/Users/marky/Desktop/work/littleJoy/assets/AppIcon.icns"
    os.makedirs(os.path.dirname(out_icns), exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        iconset = os.path.join(tmp, "AppIcon.iconset")
        os.makedirs(iconset)
        sizes = [
            (16, "icon_16x16.png"),
            (32, "icon_16x16@2x.png"),
            (32, "icon_32x32.png"),
            (64, "icon_32x32@2x.png"),
            (128, "icon_128x128.png"),
            (256, "icon_128x128@2x.png"),
            (256, "icon_256x256.png"),
            (512, "icon_256x256@2x.png"),
            (512, "icon_512x512.png"),
            (1024, "icon_512x512@2x.png"),
        ]
        cache = {}
        for px, name in sizes:
            if px not in cache:
                cache[px] = render_icon(px)
            write_png(os.path.join(iconset, name), px, px, cache[px])
        # Save a preview PNG in scratch only if needed
        subprocess.run(["iconutil", "-c", "icns", iconset, "-o", out_icns], check=True)
    print(f"Generated {out_icns}")


if __name__ == "__main__":
    main()
