"""이종석치과 로고: 로비 사인월 사진을 따라 벡터로 다시 그림.
좌표는 사진 크롭(1080x560, 사과~치과 영역) 기준으로 잡고 변환해요."""
import math
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

FONT = '/home/claude/leedent/src/app/fonts/PretendardVariable.woff2'
OUT = '/home/claude/logo/out'
import os; os.makedirs(OUT, exist_ok=True)

INK = '#17191C'

# ── 사과 (사진 크롭 좌표) ─────────────────────────────
def ellipse_path(cx, cy, rx, ry, rot_deg):
    t = math.radians(rot_deg)
    # 장축(ry) 방향 단위벡터
    ux, uy = -math.sin(t), math.cos(t)
    x1, y1 = cx - ux * ry, cy - uy * ry
    x2, y2 = cx + ux * ry, cy + uy * ry
    return (f'M {x1:.1f} {y1:.1f} A {ry} {rx} {rot_deg + 90:.1f} 1 0 {x2:.1f} {y2:.1f} '
            f'A {ry} {rx} {rot_deg + 90:.1f} 1 0 {x1:.1f} {y1:.1f} Z')

def circle_path(cx, cy, r):
    return f'M {cx - r} {cy} A {r} {r} 0 1 0 {cx + r} {cy} A {r} {r} 0 1 0 {cx - r} {cy} Z'

APPLE_BODY = ('M 150 152 C 178 145, 222 145, 246 150 '        # 윗면
              'C 256 194, 300 233, 356 228 '                    # 첫 번째 베어 문 자국
              'L 347 252 '                                      # 두 자국 사이 뾰족한 곳
              'C 346 302, 368 346, 402 362 '                    # 두 번째 베어 문 자국
              'C 396 442, 330 506, 235 508 '                    # 오른쪽 아래
              'C 128 509, 44 440, 45 330 '                      # 아래 · 왼쪽
              'C 46 232, 94 160, 150 152 Z')                     # 왼쪽 위
# 느낌표 모양 구멍: 기울어진 타원 + 아래 점
APPLE_HOLES = ellipse_path(122, 368, 16, 44, -30) + ' ' + circle_path(161, 427, 8)
APPLE = APPLE_BODY + ' ' + APPLE_HOLES
STEM_LEAVES = [
    'M 184 134 C 154 114, 150 72, 210 56 C 199 76, 193 102, 184 134 Z',   # 위로 선 잎
    'M 158 141 C 132 117, 96 117, 70 131 C 98 147, 132 152, 158 141 Z',   # 왼쪽 잎
]
# '치과' 오른쪽 위 잎 두 장 (밑동 공유)
SIDE_LEAVES = [
    'M 908 152 C 868 124, 861 70, 885 25 C 916 56, 926 106, 908 152 Z',
    'M 910 150 C 946 117, 990 111, 1031 125 C 1000 151, 955 166, 910 150 Z',
]
SIDE_LEAVES_BOX = (858, 22, 1034, 168)   # x0 y0 x1 y1
APPLE_BOX = (40, 52, 408, 512)

def metal_defs(gid):
    return f'''<linearGradient id="{gid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#F7F8F9"/><stop offset="0.38" stop-color="#C9CED4"/>
      <stop offset="0.6" stop-color="#9AA1A9"/><stop offset="0.8" stop-color="#E9ECEF"/>
      <stop offset="1" stop-color="#B9BFC6"/></linearGradient>'''

def metal_paths(paths, gid, stroke='#8F969E', sw=2, fill_rule='evenodd'):
    return ''.join(f'<path d="{d}" fill="url(#{gid})" fill-rule="{fill_rule}" stroke="{stroke}" stroke-width="{sw}" stroke-linejoin="round"/>' for d in paths)

# ── 글자 윤곽 ─────────────────────────────────────
font = TTFont(FONT)
font = instantiateVariableFont(font, {'wght': 760})
gs = font.getGlyphSet(); cmap = font.getBestCmap(); upm = font['head'].unitsPerEm

def text_path(text, size, x, baseline, tracking=0.0):
    """텍스트를 윤곽 path 로. 반환: (d, 끝 x, ink bounds)"""
    s = size / upm; pen = SVGPathPen(gs); cur = x
    bmin, bmax = [1e9, 1e9], [-1e9, -1e9]
    for ch in text:
        if ch == ' ':
            cur += size * 0.28; continue
        g = cmap[ord(ch)]
        tp = TransformPen(pen, (s, 0, 0, -s, cur, baseline))
        gs[g].draw(tp)
        bp = BoundsPen(gs); gs[g].draw(bp)
        if bp.bounds:
            x0, y0, x1, y1 = bp.bounds
            bmin = [min(bmin[0], cur + x0 * s), min(bmin[1], baseline - y1 * s)]
            bmax = [max(bmax[0], cur + x1 * s), max(bmax[1], baseline - y0 * s)]
        cur += gs[g].width * s + size * tracking
    return pen.getCommands(), cur - size * tracking, (*bmin, *bmax)

def fmt(v): return f'{v:.1f}'

def group(paths_svg, box, x, y, h):
    """box(사진 좌표) 를 (x,y) 위치·높이 h 로 옮기는 g"""
    bx0, by0, bx1, by1 = box; s = h / (by1 - by0)
    return f'<g transform="translate({fmt(x)} {fmt(y)}) scale({s:.4f}) translate({-bx0} {-by0})">{paths_svg}</g>', (bx1 - bx0) * s

def build_full(text_fill=INK, sub_fill=INK, gid='m1'):
    size = 100; base = 230
    p1, end1, b1 = text_path('이종석', size, 0, base, 0.10)
    cap_top, cap_bot = b1[1], b1[3]; cap_h = cap_bot - cap_top
    # 사과: 몸통 높이 ≈ 글자 높이 × 1.5, 글자 세로 중앙에 맞춤
    body_h_box = 508 - 145; s = cap_h * 1.5 / body_h_box
    apple_h = (APPLE_BOX[3] - APPLE_BOX[1]) * s
    body_center_box = (145 + 508) / 2
    ay = (cap_top + cap_bot) / 2 - (body_center_box - APPLE_BOX[1]) * s
    ax = end1 + size * 0.16
    apple_svg, apple_w = group(metal_paths([APPLE], gid) + metal_paths(STEM_LEAVES, gid), APPLE_BOX, ax, ay, apple_h)
    p2, end2, b2 = text_path('치과', size, ax + apple_w + size * 0.12, base, 0.10)
    # 오른쪽 잎: 높이 = 글자 높이 × 0.55, 밑동이 '과' 오른쪽 끝 조금 안쪽 · 글자 위
    lh = cap_h * 0.6; ls = lh / (SIDE_LEAVES_BOX[3] - SIDE_LEAVES_BOX[1])
    base_x_box, base_y_box = 909, 151
    lx = b2[2] - size * 0.02 - (base_x_box - SIDE_LEAVES_BOX[0]) * ls
    ly = cap_top - size * 0.12 - (base_y_box - SIDE_LEAVES_BOX[1]) * ls
    leaves_svg, leaves_w = group(metal_paths(SIDE_LEAVES, gid), SIDE_LEAVES_BOX, lx, ly, lh)
    right = max(lx + leaves_w, end2)
    # 윗줄: 보철과 전문의 (0.5 크기, 사과까지 영역 가운데)
    sub_size = size * 0.5
    sp, send, sb = text_path('보철과 전문의', sub_size, 0, 0, 0.14)
    sub_w = send
    sub_x = (end1 + ax + apple_w) / 2 - sub_w / 2 + size * 0.2
    sub_base = min(ay, cap_top) - size * 0.22
    sp, send, sb = text_path('보철과 전문의', sub_size, sub_x, sub_base, 0.14)
    top = min(sb[1], ay, ly) - 6
    bottom = max(cap_bot, ay + apple_h) + 6
    left = min(0, sub_x) - 6
    w = right + 6 - left; h = bottom - top
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="{fmt(left)} {fmt(top)} {fmt(w)} {fmt(h)}" width="{fmt(w)}" height="{fmt(h)}" role="img" aria-label="보철과 전문의 이종석치과">
  <defs>{metal_defs(gid)}</defs>
  <path d="{sp}" fill="{sub_fill}"/>
  <path d="{p1}" fill="{text_fill}"/>
  {apple_svg}
  <path d="{p2}" fill="{text_fill}"/>
  {leaves_svg}
</svg>'''
    return svg, w, h

def build_mark(gid='m2', bg=None, pad=0.14):
    bx0, by0, bx1, by1 = APPLE_BOX; bw, bh = bx1 - bx0, by1 - by0
    side = max(bw, bh) * (1 + pad * 2)
    cx, cy = (bx0 + bx1) / 2, (by0 + by1) / 2
    vb = f'{fmt(cx - side/2)} {fmt(cy - side/2)} {fmt(side)} {fmt(side)}'
    bgsvg = ''
    if bg:
        r = side * 0.22
        bgsvg = f'<rect x="{fmt(cx - side/2)}" y="{fmt(cy - side/2)}" width="{fmt(side)}" height="{fmt(side)}" rx="{fmt(r)}" fill="{bg}"/>'
    stroke = '#5C636C' if not bg else '#8F969E'
    return f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" width="512" height="512" role="img" aria-label="이종석치과 사과 심볼">
  <defs>{metal_defs(gid)}</defs>{bgsvg}
  {metal_paths([APPLE], gid, stroke, 5)}{metal_paths(STEM_LEAVES, gid, stroke, 5)}
</svg>'''

if __name__ == '__main__':
    full, w, h = build_full()
    open(f'{OUT}/logo-full.svg', 'w').write(full)
    open(f'{OUT}/logo-full-white.svg', 'w').write(build_full('#FFFFFF', '#D5D9DE', 'm3')[0])
    open(f'{OUT}/logo-mark.svg', 'w').write(build_mark())
    open(f'{OUT}/logo-mark-bg.svg', 'w').write(build_mark('m4', bg='#1D2024', pad=0.16))
    print('full', w, h)
