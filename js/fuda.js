// 札 (Fuda) 부적 출력
import * as sound from "./sound.js";

const FW = 420, FH = 760;
const RED = "#a8231f", INK = "#15100b", PAPER = "#efe4c6";
const MINCHO = '"Yu Mincho","MS Mincho","Noto Serif JP",serif';
const DOT = '"Galmuri11", monospace';

export async function drawFuda(r) {
  try { await document.fonts.load(`16px Galmuri11`); } catch (e) {}
  const c = document.createElement("canvas");
  c.width = FW; c.height = FH;
  const g = c.getContext("2d");

  // 종이
  g.fillStyle = PAPER; g.fillRect(0, 0, FW, FH);
  for (let i = 0; i < 2500; i++) {
    g.fillStyle = `rgba(90,70,40,${Math.random() * 0.08})`;
    g.fillRect(Math.random() * FW, Math.random() * FH, 1 + Math.random() * 2, 1);
  }
  // 도트 프린터 줄무늬
  for (let y = 0; y < FH; y += 4) { g.fillStyle = "rgba(0,0,0,0.025)"; g.fillRect(0, y, FW, 1); }
  // 테두리
  g.strokeStyle = RED; g.lineWidth = 6; g.strokeRect(14, 14, FW - 28, FH - 28);
  g.lineWidth = 2; g.strokeRect(24, 24, FW - 48, FH - 48);

  // 머리: 札
  g.fillStyle = RED;
  g.beginPath(); g.arc(FW / 2, 78, 38, 0, Math.PI * 2); g.fill();
  g.fillStyle = PAPER; g.font = `900 46px ${MINCHO}`; g.textAlign = "center"; g.textBaseline = "middle";
  g.fillText("札", FW / 2, 80);
  g.fillStyle = INK; g.font = `13px ${DOT}`;
  g.fillText("怪し (AYASHI-NET) 判定札 · Fuda", FW / 2, 134);

  // 이름 (세로)
  const chars = Array.from(r.name_ja || r.name_ko);
  const size = Math.min(64, 300 / Math.max(chars.length, 1));
  g.font = `900 ${size}px ${MINCHO}`;
  chars.forEach((ch, i) => g.fillText(ch, 104, 190 + size / 2 + i * size));
  g.font = `14px ${DOT}`;
  g.fillText(r.name_ko, 104, 190 + size * chars.length + 24);

  // 그림
  const ix = 178, iy = 168, iw = 210, ih = 270;
  g.fillStyle = INK; g.fillRect(ix - 3, iy - 3, iw + 6, ih + 6);
  if (r.picture) {
    g.imageSmoothingEnabled = false;
    g.drawImage(r.picture, ix, iy, iw, ih);
  }
  if (r.isNew) {
    g.fillStyle = RED; g.fillRect(ix, iy + ih - 24, 76, 24);
    g.fillStyle = PAPER; g.font = `bold 13px ${DOT}`; g.fillText("AI 생성", ix + 38, iy + ih - 11);
  }

  // 판정 도장
  g.save();
  g.translate(FW / 2, 560);
  g.rotate(-0.08);
  g.strokeStyle = RED; g.lineWidth = 5; g.strokeRect(-110, -52, 220, 104);
  g.fillStyle = RED; g.font = `900 52px ${MINCHO}`;
  g.fillText(r.verdict, 0, -6);
  g.font = `bold 15px ${DOT}`;
  g.fillText(`${r.verdictKo} 판정`, 0, 36);
  g.restore();

  // 하단
  g.fillStyle = INK; g.font = `13px ${DOT}`;
  g.fillText(r.isNew ? "[미검증 개체] AI 생성 창작물이며 실재 전승이 아님" : `출전: ${r.source || ""}`, FW / 2, 650);
  g.fillText(`祠 (Hokora) No.${r.no ?? "----"}  ·  ${r.date}`, FW / 2, 676);
  g.fillText("이 札를 지니면 괴이는 모셔진 것으로 본다", FW / 2, 702);

  // 진괴: 검게 가림
  if (r.jin) {
    g.fillStyle = "#000";
    [[60, 170, 90, 330], [ix - 3, iy - 3, iw + 6, ih + 6], [40, 640, FW - 80, 72]].forEach(([x, y, w, h]) => {
      g.fillRect(x, y, w, h);
    });
    g.save(); g.translate(FW / 2, 560); g.rotate(-0.08);
    g.fillStyle = PAPER; g.fillRect(-114, -56, 228, 112);
    g.fillStyle = "#000"; g.fillRect(-110, -52, 220, 104);
    g.fillStyle = PAPER; g.font = `bold 20px ${DOT}`;
    g.fillText("[기록 불가] 판정", 0, 0);
    g.restore();
  }
  return c;
}

/** 프린터에서 종이가 내려오는 연출 후 PNG 저장 */
export async function printOut(term, canvas, filename) {
  const wrap = term.el("div", "printer");
  const slot = term.el("div", "printer-slot", wrap);
  slot.textContent = "▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓▓";
  const paper = term.el("div", "paper", wrap);
  const img = new Image();
  img.src = canvas.toDataURL("image/png");
  img.width = FW; img.height = FH;
  paper.appendChild(img);
  const total = 4.2;
  sound.printer(total);
  const steps = 60;
  for (let i = 1; i <= steps; i++) {
    paper.style.height = `${Math.round((FH * i) / steps)}px`;
    term.scroll();
    await term.sleep((total * 1000) / steps);
  }
  const a = document.createElement("a");
  a.href = img.src;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
