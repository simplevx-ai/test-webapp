"""테스트웹앱 프로그램 아이콘 — 파랑 그라데이션 + 흰 계산기. 사용: python make_icon.py"""
import os
from PIL import Image, ImageDraw

HERE = os.path.dirname(os.path.abspath(__file__))
C1, C2 = (30, 58, 138), (37, 99, 235)
ACC = (250, 204, 21)


def lerp(a, b, t):
    return tuple(int(a[i] + (b[i] - a[i]) * t) for i in range(3))


def draw(S, maskable):
    g = Image.new('RGB', (64, 64))
    px = g.load()
    for y in range(64):
        for x in range(64):
            px[x, y] = lerp(C1, C2, (x + y) / 126)
    im = g.resize((S, S), Image.BICUBIC).convert('RGBA')
    d = ImageDraw.Draw(im)
    k = 0.72 if maskable else 1.0
    u = S * k / 100
    o = (S - S * k) / 2
    X = lambda v: o + v * u
    d.rounded_rectangle([X(26), X(14), X(74), X(86)], radius=9 * u, fill=(255, 255, 255))
    d.rounded_rectangle([X(33), X(21), X(67), X(37)], radius=4 * u, fill=C1)
    for r in range(3):
        for c in range(3):
            x0, y0 = 33 + c * 12, 44 + r * 13
            fill = ACC if (r == 2 and c == 2) else (203, 213, 225)
            d.rounded_rectangle([X(x0), X(y0), X(x0 + 9), X(y0 + 9)], radius=2.5 * u, fill=fill)
    return im


for name, S, m in [('icon-192.png', 192, False), ('icon-512.png', 512, False), ('icon-maskable-512.png', 512, True)]:
    draw(S, m).save(os.path.join(HERE, name))
print('ok')
