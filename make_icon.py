#!/usr/bin/env python3
"""Generate a crisp pixel-art Clawd macOS .icns icon with zero external deps."""
import os
import struct
import subprocess
import tempfile
import zlib

# Exact sprite matrix from obsidian-prism dual-mascot-rig.js (OFFICIAL_OPEN_REF)
CLAWD = [
    "..############..",
    "..############..",
    "..##o######o##..",
    "..##o######o##..",
    "..############..",
    "################",
    "################",
    "..############..",
    "...#.#....#.#...",
    "...#.#....#.#...",
]

BG_TOP = (255, 244, 232, 255)      # Warm cream peach
BG_BOTTOM = (255, 224, 200, 255)   # Soft apricot
BODY = (217, 119, 87, 255)         # #d97757 Clawd orange
SHADOW = (191, 104, 76, 255)       # #bf684c shade
EYE = (20, 20, 19, 255)            # #141413
GROUND_SHADOW = (150, 95, 70, 52)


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
    radius = size * 0.22
    pad = size * 0.08
    inner_min = pad
    inner_max = size - pad
    grid_w = len(CLAWD[0])
    grid_h = len(CLAWD)

    cell = (size * 0.68) / grid_w
    ox = (size - grid_w * cell) / 2.0
    oy = (size - grid_h * cell) / 2.0 - size * 0.01

    shadow_cx = size / 2.0
    shadow_cy = oy + grid_h * cell + size * 0.025
    shadow_rx = size * 0.26
    shadow_ry = size * 0.04

    for y in range(size):
        row = bytearray(size * 4)
        t = y / max(1, size - 1)
        br = int(BG_TOP[0] * (1 - t) + BG_BOTTOM[0] * t)
        bg = int(BG_TOP[1] * (1 - t) + BG_BOTTOM[1] * t)
        bb = int(BG_TOP[2] * (1 - t) + BG_BOTTOM[2] * t)

        for x in range(size):
            # Rounded square mask (macOS Big Sur+ icon shape)
            dx = max(inner_min + radius - x, 0, x - (inner_max - radius))
            dy = max(inner_min + radius - y, 0, y - (inner_max - radius))
            dist = (dx * dx + dy * dy) ** 0.5
            if dist > radius + 0.5:
                continue
            alpha = 255 if dist <= radius - 0.5 else int(255 * (radius + 0.5 - dist))

            r, g, b = br, bg, bb

            # Ground shadow ellipse
            sdx = (x - shadow_cx) / shadow_rx
            sdy = (y - shadow_cy) / shadow_ry
            if sdx * sdx + sdy * sdy <= 1.0:
                sa = GROUND_SHADOW[3] / 255.0 * (1.0 - (sdx * sdx + sdy * sdy) * 0.5)
                r = int(r * (1 - sa) + GROUND_SHADOW[0] * sa)
                g = int(g * (1 - sa) + GROUND_SHADOW[1] * sa)
                b = int(b * (1 - sa) + GROUND_SHADOW[2] * sa)

            # Pixel sprite
            gx = int((x - ox) // cell)
            gy = int((y - oy) // cell)
            if 0 <= gx < grid_w and 0 <= gy < grid_h:
                ch = CLAWD[gy][gx]
                if ch == "#":
                    c = SHADOW if gy >= 6 else BODY
                    r, g, b = c[0], c[1], c[2]
                elif ch == "o":
                    r, g, b = EYE[0], EYE[1], EYE[2]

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
        subprocess.run(["iconutil", "-c", "icns", iconset, "-o", out_icns], check=True)
    print(f"Generated {out_icns}")


if __name__ == "__main__":
    main()
