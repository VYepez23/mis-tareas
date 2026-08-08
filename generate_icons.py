import struct, zlib, os

def make_png(path, size, bg, fg):
    w = h = size
    pixels = bytearray([bg[0], bg[1], bg[2], 255] * (w * h))

    def set_px(x, y, color):
        if 0 <= x < w and 0 <= y < h:
            i = (y * w + x) * 4
            r, g, b = color[:3]
            pixels[i:i+4] = bytes([r, g, b, 255])

    def thick_line(x0, y0, x1, y1, thickness, color):
        dx = x1 - x0
        dy = y1 - y0
        dist = max(1, int((dx * dx + dy * dy) ** 0.5))
        for step in range(dist + 1):
            t = step / dist
            cx = x0 + dx * t
            cy = y0 + dy * t
            r = thickness // 2
            for ox in range(-r, r + 1):
                for oy in range(-r, r + 1):
                    if ox * ox + oy * oy <= r * r:
                        set_px(int(cx + ox), int(cy + oy), color)

    # rounded-square background mask
    radius = size // 6
    for y in range(h):
        for x in range(w):
            cx = min(max(x, radius), w - radius - 1)
            cy = min(max(y, radius), h - radius - 1)
            if (x - cx) ** 2 + (y - cy) ** 2 > radius ** 2 and (x < radius or x >= w - radius) and (y < radius or y >= h - radius):
                i = (y * w + x) * 4
                pixels[i:i+4] = bytes([0, 0, 0, 0])

    # checkmark
    t = max(4, size // 12)
    thick_line(size * 0.28, size * 0.53, size * 0.44, size * 0.70, t, fg)
    thick_line(size * 0.44, size * 0.70, size * 0.74, size * 0.32, t, fg)

    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data))

    sig = b'\x89PNG\r\n\x1a\n'
    ihdr = struct.pack('>IIBBBBB', w, h, 8, 6, 0, 0, 0)
    raw = bytearray()
    stride = w * 4
    for y in range(h):
        raw.append(0)
        raw.extend(pixels[y*stride:(y+1)*stride])
    idat = zlib.compress(bytes(raw), 9)

    with open(path, 'wb') as f:
        f.write(sig)
        f.write(chunk(b'IHDR', ihdr))
        f.write(chunk(b'IDAT', idat))
        f.write(chunk(b'IEND', b''))

bg = (79, 127, 174)  # app accent color
fg = (255, 255, 255)

out_dir = os.path.dirname(os.path.abspath(__file__))
make_png(os.path.join(out_dir, 'icon-192.png'), 192, bg, fg)
make_png(os.path.join(out_dir, 'icon-512.png'), 512, bg, fg)
make_png(os.path.join(out_dir, 'apple-touch-icon.png'), 180, bg, fg)
print('icons generated')
