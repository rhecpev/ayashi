// .GIF 열람 연출: 원화(또는 임시 도판)를 4단계 회색으로 디더링하고 위에서부터 한 줄씩 그린다
const W = 168, H = 216;
const LEVELS = [0, 85, 170, 255];

function rng(seedStr) {
  let h = 2166136261;
  for (const c of seedStr) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 10000) / 10000; };
}

function loadImage(src) {
  return new Promise((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });
}

/** 원화가 없을 때: 한자 이름을 목판처럼 찍은 임시 도판 */
function placeholder(c, text, seed) {
  const g = c.getContext("2d");
  const r = rng(seed || text);
  const grd = g.createLinearGradient(0, 0, 0, H);
  grd.addColorStop(0, "#e8e0cc"); grd.addColorStop(1, "#b9ae94");
  g.fillStyle = grd; g.fillRect(0, 0, W, H);
  // 먹 번짐
  for (let i = 0; i < 14; i++) {
    g.fillStyle = `rgba(20,15,10,${0.05 + r() * 0.12})`;
    g.beginPath();
    g.ellipse(r() * W, r() * H, 8 + r() * 40, 6 + r() * 30, r() * 3, 0, Math.PI * 2);
    g.fill();
  }
  // 세로 한자
  const chars = Array.from(text);
  const size = Math.min(70, (H - 30) / Math.max(chars.length, 1));
  g.fillStyle = "#120c08";
  g.font = `900 ${size}px "Yu Mincho","MS Mincho","Noto Serif JP",serif`;
  g.textAlign = "center"; g.textBaseline = "middle";
  const top = (H - size * chars.length) / 2 + size / 2;
  chars.forEach((ch, i) => g.fillText(ch, W / 2 + (r() - 0.5) * 4, top + i * size));
  // 판목 결
  for (let y = 0; y < H; y += 3) {
    g.fillStyle = `rgba(0,0,0,${r() * 0.06})`;
    g.fillRect(0, y, W, 1);
  }
  // 테두리
  g.strokeStyle = "#120c08"; g.lineWidth = 4; g.strokeRect(6, 6, W - 12, H - 12);
}

/** Floyd–Steinberg 디더링 */
function dither(c) {
  const g = c.getContext("2d");
  const img = g.getImageData(0, 0, W, H);
  const d = img.data;
  const lum = new Float32Array(W * H);
  for (let i = 0; i < W * H; i++) lum[i] = d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const i = y * W + x;
      const old = lum[i];
      let best = LEVELS[0];
      for (const l of LEVELS) if (Math.abs(l - old) < Math.abs(best - old)) best = l;
      const err = old - best;
      lum[i] = best;
      if (x + 1 < W) lum[i + 1] += err * 7 / 16;
      if (y + 1 < H) {
        if (x > 0) lum[i + W - 1] += err * 3 / 16;
        lum[i + W] += err * 5 / 16;
        if (x + 1 < W) lum[i + W + 1] += err * 1 / 16;
      }
    }
  }
  for (let i = 0; i < W * H; i++) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = lum[i]; d[i * 4 + 3] = 255; }
  g.putImageData(img, 0, 0);
}

/**
 * 그림 캔버스를 만든다.
 * - image가 있으면: 이미 디더링된 원화 GIF(images/*.gif)를 그대로 쓴다.
 * - 없으면: 한자 이름으로 임시 도판을 만들어 디더링한다.
 */
export async function makePicture({ image, text, seed }) {
  if (image) {
    try {
      const im = await loadImage(image);
      const c = document.createElement("canvas");
      c.width = im.naturalWidth; c.height = im.naturalHeight;
      c.getContext("2d").drawImage(im, 0, 0);
      return { canvas: c, usedImage: true };
    } catch (e) { /* 실패 시 임시 도판 */ }
  }
  const c = document.createElement("canvas");
  c.width = W; c.height = H;
  placeholder(c, text, seed);
  dither(c);
  return { canvas: c, usedImage: false };
}

/** 위에서부터 한 줄씩 그려지는 .GIF 열람 */
export async function reveal(term, src, { filename, credit, parent }) {
  const box = term.el("div", "gif", parent || term.out);
  const head = term.el("div", "gif-head", box);
  const w = src.width, h = src.height;
  const view = document.createElement("canvas");
  view.width = w; view.height = h;
  view.className = "gif-canvas";
  // 화면 표시 크기: 높이 520px 안쪽에서 정수배로 키워 도트를 또렷하게
  const scale = Math.max(1, Math.floor(Math.min(520 / h, 740 / w))) || 1;
  view.style.width = `${w * scale}px`;
  view.style.height = `${h * scale}px`;
  box.appendChild(view);
  const foot = term.el("div", "gif-foot", box);
  const g = view.getContext("2d");
  g.fillStyle = "#000"; g.fillRect(0, 0, w, h);
  const rows = 2;
  const delay = Math.max(8, Math.round((3200 * term.pace) / (h / rows))); // 약 3초 × pace에 걸쳐 그려짐
  for (let y = 0; y < h; y += rows) {
    g.drawImage(src, 0, y, w, rows, 0, y, w, rows);
    const pct = Math.min(100, Math.round(((y + rows) / h) * 100));
    const bar = "█".repeat(Math.round(pct / 5)).padEnd(20, "░");
    head.textContent = `그림파일 열람(.GIF) ─ ${filename}  ${bar} ${pct}%`;
    if (!term.skipping) await term.sleep(delay);
  }
  g.drawImage(src, 0, 0);
  head.textContent = `그림파일 열람(.GIF) ─ ${filename}  ${w}x${h} 4색  완료`;
  foot.textContent = credit;
  term.scroll();
  return view;
}
