// .GIF 열람 연출: 원화(또는 임시 도판)를 4단계 회색으로 디더링하고 위에서부터 한 줄씩 그린다
import * as sound from "./sound.js";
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
  // term.el은 만들 때 맨 아래로 스크롤하므로, 그림 영역은 직접 만들어 스크롤을 제어한다
  const box = document.createElement("div");
  box.className = "gif";
  (parent || term.out).appendChild(box);
  const head = document.createElement("div");
  head.className = "gif-head";
  box.appendChild(head);
  const w = src.width, h = src.height;
  const view = document.createElement("canvas");
  view.width = w; view.height = h;
  view.className = "gif-canvas";
  // 화면 표시 크기: 높이 520px 안쪽에서 정수배로 키워 도트를 또렷하게
  const scale = Math.max(1, Math.floor(Math.min(520 / h, 740 / w))) || 1;
  view.style.width = `${w * scale}px`;
  view.style.height = `${h * scale}px`;
  box.appendChild(view);
  const g = view.getContext("2d");
  g.fillStyle = "#000"; g.fillRect(0, 0, w, h);

  // 그려지는 줄을 따라 화면이 내려간다 (그 줄이 화면 높이의 70% 지점에 오도록, 위로는 되돌리지 않음)
  const out = term.out;
  const canvasTop = () => view.getBoundingClientRect().top - out.getBoundingClientRect().top + out.scrollTop;
  const follow = (y) => {
    const target = canvasTop() + y * scale - out.clientHeight * 0.7;
    if (target > out.scrollTop) out.scrollTop = target;
  };
  // 시작 전: 그림 제목줄과 그림 윗부분이 보이도록 부드럽게 내려감
  {
    const start = out.scrollTop;
    const end = Math.max(start, canvasTop() - out.clientHeight * 0.25);
    for (let i = 1; i <= 20 && end > start; i++) {
      out.scrollTop = start + (end - start) * (1 - Math.pow(1 - i / 20, 3));
      await term.sleep(16 * term.pace);
    }
  }

  const rows = 2;
  const delay = Math.max(8, Math.round((3200 * term.pace) / (h / rows))); // 약 3초 × pace에 걸쳐 그려짐
  const stopScan = sound.scan(); // 그림파일 수신음
  for (let y = 0; y < h; y += rows) {
    g.drawImage(src, 0, y, w, rows, 0, y, w, rows);
    const pct = Math.min(100, Math.round(((y + rows) / h) * 100));
    const bar = "█".repeat(Math.round(pct / 5)).padEnd(20, "░");
    head.textContent = `그림파일 열람(.GIF) ─ ${filename}  ${bar} ${pct}%`;
    follow(y + rows);
    if (!term.skipping) await term.sleep(delay);
  }
  stopScan();
  sound.beep(1760, 0.05);
  g.drawImage(src, 0, 0);
  head.textContent = `그림파일 열람(.GIF) ─ ${filename}  ${w}x${h} 4색  완료`;
  const foot = document.createElement("div");
  foot.className = "gif-foot";
  foot.textContent = credit;
  box.appendChild(foot);
  // 끝: 출처 줄까지 부드럽게 내려감
  {
    const start = out.scrollTop;
    const end = out.scrollHeight - out.clientHeight;
    for (let i = 1; i <= 15 && end > start; i++) {
      out.scrollTop = start + (end - start) * (1 - Math.pow(1 - i / 15, 3));
      await term.sleep(16);
    }
  }
  return view;
}
