"""신종 괴이 2종을 세키엔 목판화풍으로 그린다 (먹선 + 미색 종이 + 세로 이름표)."""
import math, random, sys, os
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageOps

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
W, H = 600, 780
PAPER = (242, 236, 220)
INK = (22, 18, 14)
FONT = "C:/Windows/Fonts/yumindb.ttf"
FONT_L = "C:/Windows/Fonts/yuminl.ttf"


def base(seed):
    random.seed(seed)
    im = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(im)
    # 종이 얼룩
    for _ in range(2500):
        x, y = random.randrange(W), random.randrange(H)
        c = 228 + random.randrange(14)
        d.point((x, y), fill=(c, c - 5, c - 18))
    # 테두리
    d.rectangle((14, 14, W - 15, H - 15), outline=INK, width=3)
    return im, d


def label(d, kanji, kana):
    """세키엔식 이름표: 오른쪽 위 ○ + 세로 한자 + 작은 가나"""
    x = W - 70
    d.ellipse((x - 2, 30, x + 22, 54), outline=INK, width=2)
    f = ImageFont.truetype(FONT, 40)
    for i, ch in enumerate(kanji):
        d.text((x - 10, 66 + i * 44), ch, font=f, fill=INK)
    fk = ImageFont.truetype(FONT_L, 15)
    for i, ch in enumerate(kana):
        d.text((x - 32, 70 + i * 17), ch, font=fk, fill=INK)


def wobbly(d, pts, width=3, jitter=1.2):
    """붓선처럼 약간 흔들리는 선"""
    out = [(x + random.uniform(-jitter, jitter), y + random.uniform(-jitter, jitter)) for x, y in pts]
    d.line(out, fill=INK, width=width, joint="curve")


def hatch(d, box, n=60, angle=0.8, length=10, width=1):
    x0, y0, x1, y1 = box
    for _ in range(n):
        x, y = random.uniform(x0, x1), random.uniform(y0, y1)
        d.line((x, y, x + length * math.cos(angle), y + length * math.sin(angle)), fill=INK, width=width)


def cloud(d, cx, cy, r, turns=2.2, width=2):
    """세키엔풍 소용돌이 구름"""
    pts = []
    for i in range(80):
        t = i / 80 * turns * 2 * math.pi
        rr = r * (1 - i / 95)
        pts.append((cx + rr * math.cos(t), cy + rr * 0.6 * math.sin(t)))
    wobbly(d, pts, width)


# ---------------- 일식귀 一食鬼 ----------------
def ilsikgwi():
    im, d = base(11)
    label(d, "一食鬼", "いちしよくき")
    # 배경 구름
    cloud(d, 120, 110, 70)
    cloud(d, 230, 70, 45)
    # 휴대전화
    px0, py0, px1, py1 = 150, 360, 420, 740
    d.rounded_rectangle((px0, py0, px1, py1), radius=26, outline=INK, width=5)
    d.rounded_rectangle((px0 + 16, py0 + 40, px1 - 16, py1 - 46), radius=6, outline=INK, width=2)
    d.ellipse(((px0 + px1) / 2 - 12, py1 - 36, (px0 + px1) / 2 + 12, py1 - 12), outline=INK, width=2)
    # 대화 말풍선과 숫자 1
    f1 = ImageFont.truetype(FONT, 22)
    bubbles = [(180, 420, 330, 456, "L"), (240, 474, 388, 510, "R"), (180, 528, 300, 564, "L"),
               (230, 582, 388, 618, "R"), (180, 636, 320, 672, "L")]
    ones = []
    for x0, y0, x1, y1, side in bubbles:
        d.rounded_rectangle((x0, y0, x1, y1), radius=12, outline=INK, width=2)
        for k in range(3):  # 글줄
            yy = y0 + 12 + k * 8
            if yy < y1 - 6:
                d.line((x0 + 12, yy, x1 - 14 - random.randrange(30), yy), fill=INK, width=2)
        ox = x1 + 6 if side == "L" else x0 - 18
        if side == "L":
            ones.append((ox, y1 - 24))
    # 남은 1들 (하나는 먹히는 중)
    for i, (ox, oy) in enumerate(ones):
        if i == 1:
            continue
        d.text((ox, oy), "1", font=f1, fill=INK)

    # 귀신: 전화기 윗변에 쪼그려 앉음
    cx, cy = 300, 300
    # 몸통 (먹으로 칠하고 털 결)
    d.ellipse((cx - 62, cy - 30, cx + 62, cy + 70), fill=INK)
    for _ in range(70):
        a = random.uniform(math.pi * 0.1, math.pi * 0.9)
        x = cx + 62 * math.cos(a) * random.uniform(0.7, 1.05)
        y = cy + 20 + 50 * math.sin(a) * random.uniform(0.7, 1.05)
        d.line((x, y, x + random.uniform(-6, 6), y + random.uniform(6, 14)), fill=INK, width=2)
    # 다리 (전화기 모서리를 움켜쥠)
    wobbly(d, [(cx - 50, cy + 50), (cx - 80, cy + 64), (cx - 92, cy + 66)], 7)
    wobbly(d, [(cx + 50, cy + 50), (cx + 84, cy + 62), (cx + 96, cy + 66)], 7)
    for sx in (-1, 1):  # 발톱
        for k in range(3):
            bx = cx + sx * (90 + k * 5)
            d.line((bx, cy + 64, bx + sx * 4, cy + 76), fill=INK, width=3)
    # 머리
    hx, hy = cx + 6, cy - 78
    d.ellipse((hx - 58, hy - 52, hx + 58, hy + 52), fill=PAPER, outline=INK, width=4)
    # 뿔
    d.polygon([(hx - 40, hy - 36), (hx - 56, hy - 98), (hx - 18, hy - 46)], fill=INK)
    d.polygon([(hx + 30, hy - 42), (hx + 44, hy - 104), (hx + 52, hy - 34)], fill=INK)
    # 헝클어진 머리털
    for _ in range(26):
        a = random.uniform(math.pi * 1.05, math.pi * 1.95)
        x0, y0 = hx + 52 * math.cos(a), hy + 48 * math.sin(a)
        d.line((x0, y0, x0 + 18 * math.cos(a) + random.uniform(-6, 6), y0 + 18 * math.sin(a)), fill=INK, width=2)
    # 눈 (크게 부릅뜬)
    for ex in (-22, 22):
        d.ellipse((hx + ex - 14, hy - 22, hx + ex + 14, hy + 6), fill=PAPER, outline=INK, width=3)
        d.ellipse((hx + ex - 5 + 4, hy - 12, hx + ex + 5 + 4, hy - 2), fill=INK)
    # 입 (오므려 후루룩)
    d.ellipse((hx - 12, hy + 16, hx + 12, hy + 34), fill=INK)
    # 젓가락 든 팔
    # '1'을 국수처럼: 말풍선 옆 숫자에서 입까지 구불구불 끌려 올라가는 1
    sx, sy = ones[1][0] + 6, ones[1][1] + 10
    pts = []
    for i in range(60):
        t = i / 59
        x = sx + (hx + 4 - sx) * t + 22 * math.sin(t * 7)
        y = sy + (hy + 26 - sy) * t
        pts.append((x, y))
    wobbly(d, pts, 4, 0.4)
    # 젓가락 든 팔: 국수 중간을 집어 올림
    gx, gy = pts[38]
    wobbly(d, [(cx + 40, cy - 10), (cx + 80, cy - 20), (cx + 96, cy - 40)], 7)
    d.line((cx + 96, cy - 42, gx - 2, gy + 2), fill=INK, width=3)
    d.line((cx + 104, cy - 36, gx + 6, gy + 6), fill=INK, width=3)
    d.line((sx - 8, sy - 6, sx, sy - 14), fill=INK, width=4)  # 1의 머리 깃
    # 그림자 해칭
    hatch(d, (px0 + 10, py1 + 4, px1 + 40, py1 + 20), 80, 0.3, 14)
    hatch(d, (cx - 70, cy + 40, cx + 70, cy + 70), 40, 0.9, 8)
    return im


# ---------------- 합승귀 合乘鬼 ----------------
def hapseunggwi():
    im, d = base(23)
    label(d, "合乘鬼", "がふじようき")
    # 엘리베이터 상자 (원근)
    ox0, oy0, ox1, oy1 = 60, 110, 470, 750   # 앞 테두리
    bx0, by0, bx1, by1 = 150, 190, 380, 660  # 뒷벽
    d.rectangle((ox0, oy0, ox1, oy1), outline=INK, width=4)
    d.rectangle((bx0, by0, bx1, by1), outline=INK, width=3)
    for a, b in [((ox0, oy0), (bx0, by0)), ((ox1, oy0), (bx1, by0)), ((ox0, oy1), (bx0, by1)), ((ox1, oy1), (bx1, by1))]:
        d.line(a + b, fill=INK, width=3)
    # 바닥 판자 결
    for k in range(1, 6):
        t = k / 6
        d.line((ox0 + (bx0 - ox0) * t, oy1 + (by1 - oy1) * t, ox1 + (bx1 - ox1) * t, oy1 + (by1 - oy1) * t), fill=INK, width=1)
    # 옆벽 해칭 (어둠)
    hatch(d, (ox0 + 4, oy0 + 40, bx0 - 6, oy1 - 40), 220, 1.2, 12)
    hatch(d, (bx1 + 6, oy0 + 40, ox1 - 4, oy1 - 40), 220, 1.9, 12)
    # 층수 표시판 '四'
    d.rectangle((228, 132, 302, 172), fill=INK)
    fk = ImageFont.truetype(FONT, 30)
    d.text((249, 134), "四", font=fk, fill=PAPER)
    # 뒷벽 거울: 겹겹의 반사
    frames = []
    x0, y0, x1, y1 = bx0 + 14, by0 + 14, bx1 - 14, by1 - 14
    for k in range(7):
        frames.append((x0, y0, x1, y1))
        d.rectangle((x0, y0, x1, y1), outline=INK, width=2 if k else 3)
        dx, dy = (x1 - x0) * 0.09, (y1 - y0) * 0.09
        x0, y0, x1, y1 = x0 + dx + 2, y0 + dy, x1 - dx + 2, y1 - dy
    # 반사된 '나' (작아지는 실루엣) – 등만 보임
    def person(cx, foot, h, ghost=False):
        head_r = h * 0.11
        hy = foot - h + head_r
        if ghost:
            # 긴 머리에 흰 얼굴, 이쪽을 봄
            hr = h * 0.14
            hy = foot - h + hr
            # 흰 옷 몸통
            d.polygon([(cx - h * 0.15, hy + hr * 0.8), (cx + h * 0.15, hy + hr * 0.8), (cx + h * 0.22, foot), (cx - h * 0.22, foot)], fill=PAPER, outline=INK)
            d.line((cx, hy + hr, cx - h * 0.06, foot), fill=INK, width=1)  # 옷깃 여밈
            # 등 뒤로 흘러내리는 검은 머리 (얼굴 양옆, 어깨 아래까지)
            d.polygon([(cx - hr * 1.15, hy - hr * 0.6), (cx + hr * 1.15, hy - hr * 0.6), (cx + hr * 1.5, hy + h * 0.42), (cx + hr * 0.55, hy + h * 0.36),
                       (cx + hr * 0.6, hy + hr * 0.4), (cx - hr * 0.6, hy + hr * 0.4), (cx - hr * 0.55, hy + h * 0.36), (cx - hr * 1.5, hy + h * 0.42)], fill=INK)
            d.ellipse((cx - hr * 1.15, hy - hr * 1.15, cx + hr * 1.15, hy + hr * 0.4), fill=INK)
            # 흰 얼굴과 눈
            d.ellipse((cx - hr * 0.62, hy - hr * 0.55, cx + hr * 0.62, hy + hr * 0.95), fill=PAPER)
            d.ellipse((cx - hr * 0.42, hy - hr * 0.05, cx - hr * 0.14, hy + hr * 0.2), fill=INK)
            d.ellipse((cx + hr * 0.14, hy - hr * 0.05, cx + hr * 0.42, hy + hr * 0.2), fill=INK)
            d.line((cx - hr * 0.18, hy + hr * 0.6, cx + hr * 0.18, hy + hr * 0.6), fill=INK, width=2)
        else:
            d.ellipse((cx - head_r, hy - head_r, cx + head_r, hy + head_r), fill=INK)
            d.polygon([(cx - h * 0.17, hy + head_r), (cx + h * 0.17, hy + head_r), (cx + h * 0.2, foot), (cx - h * 0.2, foot)], fill=INK)

    # 거울 속: 겹겹이 작아지는 '나'. 가장 앞 반사에만 내 옆에 '한 명 더'
    for k in range(len(frames) - 1, 0, -1):  # 깊은 것부터 그려 앞 반사가 위에 오도록
        fx0, fy0, fx1, fy1 = frames[k]
        fw, fh = fx1 - fx0, fy1 - fy0
        h = fh * 0.66
        person(fx0 + fw * 0.34, fy1 - 3, h)
        if k == 1:
            person(fx0 + fw * 0.68, fy1 - 3, h * 1.06, ghost=True)
    # 앞쪽의 진짜 '나': 왼쪽 아래에 뒷모습 (어깨까지만)
    d.ellipse((95, 560, 175, 640), fill=INK)
    d.polygon([(70, 640), (200, 640), (230, 760), (40, 760)], fill=INK)
    return im


# ---------------- 축삼명 丑三鳴 ----------------
def chuksammyeong():
    im, d = base(37)
    # 밤: 화면 대부분을 먹으로
    d.rectangle((18, 18, W - 19, H - 19), fill=INK)
    # 어둠의 결 (먹 번짐)
    for _ in range(900):
        x, y = random.uniform(20, W - 20), random.uniform(20, H - 20)
        c = random.randrange(26, 46)
        d.line((x, y, x + random.uniform(-14, 14), y + random.uniform(2, 9)), fill=(c, c - 3, c - 6), width=1)
    # 이름표 자리 (종이색 띠)
    d.rectangle((W - 100, 20, W - 20, 250), fill=PAPER)
    label(d, "丑三鳴", "うしみつなき")

    # 바닥선과 이불
    floor_y = 610
    d.line((20, floor_y, W - 20, floor_y - 20), fill=(70, 64, 56), width=2)
    d.polygon([(40, 640), (470, 610), (560, 760), (20, 760)], fill=(58, 52, 44))
    for k in range(9):  # 이불 무늬 (격자)
        d.line((60 + k * 48, 632 - k * 3, 40 + k * 60, 760), fill=(30, 26, 22), width=2)
    # 베개와 자는 사람의 머리 (눈을 부릅뜸, 굳어 있음)
    d.ellipse((380, 586, 480, 626), fill=(150, 140, 120))
    hx, hy = 420, 586
    d.ellipse((hx - 30, hy - 30, hx + 30, hy + 30), fill=(200, 190, 170))
    d.pieslice((hx - 34, hy - 38, hx + 34, hy + 26), 180, 360, fill=INK)  # 머리카락
    for ex in (-12, 12):
        d.ellipse((hx + ex - 7, hy - 4, hx + ex + 7, hy + 6), fill=(245, 240, 228))
        d.ellipse((hx + ex - 2, hy - 1, hx + ex + 2, hy + 3), fill=INK)
    d.ellipse((hx - 5, hy + 12, hx + 5, hy + 20), fill=INK)  # 벌어진 입

    # 머리맡 바닥의 휴대전화: 홀로 빛남
    ph = (230, 596, 290, 616)
    # 빛 (위로 퍼지는 원뿔, 바깥으로 갈수록 흐려짐)
    glow = Image.new("L", (W, H), 0)
    gd = ImageDraw.Draw(glow)
    gd.polygon([(236, 600), (284, 600), (420, 40), (60, 40)], fill=150)
    glow = glow.filter(ImageFilter.GaussianBlur(28))
    light = Image.new("RGB", (W, H), (235, 230, 215))
    im.paste(light, (0, 0), glow)
    d = ImageDraw.Draw(im)
    d.rectangle(ph, fill=(250, 248, 240), outline=INK, width=2)
    fs = ImageFont.truetype(FONT, 13)
    d.text((247, 598), "丑三", font=fs, fill=INK)

    # 얼굴 없는 형체: 빛 속에서 길게 솟아 꺾여 숙임 (창백하고 앙상함)
    BODY = (226, 220, 204)

    def curve(pts, n=90):
        """Catmull-Rom 곡선으로 매끈하게"""
        P = [pts[0]] + pts + [pts[-1]]
        out = []
        for i in range(1, len(P) - 2):
            p0, p1, p2, p3 = P[i - 1], P[i], P[i + 1], P[i + 2]
            for k in range(n // (len(pts) - 1)):
                t = k / (n // (len(pts) - 1))
                t2, t3 = t * t, t * t * t
                out.append(tuple(0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3) for j in (0, 1)))
        out.append(pts[-1])
        return out

    def tube(pts, r0, r1, outline=3, rf=None):
        """굵기가 변하는 살갗 (먹 테두리 + 창백한 속). rf(t)가 있으면 그 굵기 곡선을 쓴다"""
        c = curve(pts)
        for pass_ in (0, 1):
            for i, (x, y) in enumerate(c):
                t = i / (len(c) - 1)
                r = rf(t) if rf else r0 + (r1 - r0) * t
                rr = r + outline if pass_ == 0 else r
                d.ellipse((x - rr, y - rr, x + rr, y + rr), fill=INK if pass_ == 0 else BODY)
        return c

    # 뒤로 축 늘어진 팔 (몸통보다 먼저)
    tube([(236, 268), (214, 360), (196, 450), (190, 530)], 7, 5)
    # 몸통: 휴대전화 빛에서 가늘게 솟아나 위로 갈수록 굵어지고, 꺾여 내려옴
    spine = tube([(260, 598), (244, 470), (232, 340), (246, 230), (296, 172), (356, 176), (392, 222)], 0, 0,
                 rf=lambda t: 5 + 22 * math.sin(min(t, 0.85) / 0.85 * math.pi * 0.62))
    # 갈비뼈
    for i in range(14, 52, 6):
        x, y = spine[i]
        d.arc((x - 18, y - 6, x + 18, y + 10), 200, 340, fill=INK, width=2)
    # 뻗은 팔: 자는 사람 얼굴 쪽으로
    arm = tube([(250, 262), (300, 330), (350, 420), (388, 520)], 7, 4)
    ax, ay = arm[-1]
    # 지나치게 긴 손가락 (마디가 꺾임)
    for k, ang in enumerate([0.95, 1.18, 1.4, 1.62, 1.86]):
        L = 46 + (k % 2) * 16
        mx, my = ax + L * math.cos(ang), ay + L * math.sin(ang)
        ex, ey = mx + L * 0.8 * math.cos(ang + 0.55), my + L * 0.8 * math.sin(ang + 0.55)
        for wdt, col in ((6, INK), (3, BODY)):
            d.line((ax, ay, mx, my), fill=col, width=wdt)
            d.line((mx, my, ex, ey), fill=col, width=wdt)

    # 머리: 아래로 꺾여 매달림. 긴 머리카락이 얼굴 앞으로 늘어지고, 그 틈으로 검게 벌어진 입만 보임
    fx, fy = 410, 280
    hr = 46
    # 머리 뒤로 번지는 빛: 검은 머리카락이 실루엣으로 드러나게
    halo = Image.new("L", (W, H), 0)
    ImageDraw.Draw(halo).ellipse((fx - 120, fy - 110, fx + 120, fy + 260), fill=170)
    halo = halo.filter(ImageFilter.GaussianBlur(40))
    im.paste(Image.new("RGB", (W, H), (210, 204, 188)), (0, 0), halo)
    d = ImageDraw.Draw(im)
    tube([(392, 222), (404, 240)], 9, 9)  # 빛에 덮인 목을 다시 이어 그림
    d.ellipse((fx - hr, fy - hr * 1.15, fx + hr, fy + hr), fill=BODY, outline=INK, width=3)
    # 검은 머리카락 장막: 머리 위에서 바닥 가까이까지
    for k in range(64):
        sx = fx - hr - 4 + k * ((2 * hr + 8) / 63)
        if abs(sx - fx) < 9:  # 가운데 틈으로 얼굴이 살짝 보임
            continue
        top = fy - hr * 1.1 + (abs(sx - fx) / hr) ** 2 * 18
        end = fy + 190 + random.uniform(-30, 50) - abs(sx - fx) * 0.8
        wobbly(d, [(sx, top), (sx + random.uniform(-2, 2), fy + 40), (sx + random.uniform(-7, 7), end)], 2, 0.6)
    d.ellipse((fx - 7, fy + 2, fx + 7, fy + 44), fill=INK)  # 세로로 길게 벌어진 입

    # 어둠 속의 눈들
    for ex, ey, s in [(70, 120, 1), (110, 300, 0.8), (520, 380, 1.1), (470, 520, 0.7), (90, 480, 0.9), (180, 90, 0.6), (530, 300, 0.7), (60, 560, 0.8)]:
        for dx in (-10 * s, 10 * s):
            d.ellipse((ex + dx - 6 * s, ey - 3 * s, ex + dx + 6 * s, ey + 3 * s), fill=(235, 230, 215))
            d.ellipse((ex + dx - 1.5 * s, ey - 1.5 * s, ex + dx + 1.5 * s, ey + 1.5 * s), fill=INK)
    return im


def to_gif(im, path, h=260):
    levels = [0, 85, 170, 255]
    pal = Image.new("P", (1, 1))
    pal.putpalette(sum(([v, v, v] for v in levels), []) + [0, 0, 0] * 252)
    g = ImageOps.autocontrast(im.convert("L"), cutoff=1)
    g = g.resize((round(g.width * h / g.height), h), Image.LANCZOS)
    g.convert("RGB").quantize(palette=pal, dither=Image.Dither.FLOYDSTEINBERG).save(path, optimize=True)


for name, fn in [("new-ilsikgwi", ilsikgwi), ("new-hapseunggwi", hapseunggwi), ("new-chuksammyeong", chuksammyeong)]:
    im = fn()
    im.save(f"{OUT}/{name}.png")
    to_gif(im, f"{OUT}/{name}.gif")
# 확인용 나란히
a, b = Image.open(f"{OUT}/new-ilsikgwi.png"), Image.open(f"{OUT}/new-hapseunggwi.png")
sheet = Image.new("RGB", (W * 2 + 20, H), "white")
sheet.paste(a, (0, 0)); sheet.paste(b, (W + 20, 0))
sheet.save(f"{OUT}/preview.png")
print("ok")
