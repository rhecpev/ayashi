// 怪し (Ayashi) 메인 흐름: ① 접속·검색 → ②/③ → ④ 판정 → ⑤ 진괴 / ⑥ 祠 / ⑦ 札
import { createTerm } from "./term.js";
import * as sound from "./sound.js";
import * as ai from "./ai.js";
import { makePicture, reveal } from "./dither.js";
import { startEffect } from "./effects.js";
import { drawFuda, printOut } from "./fuda.js";

const $ = (s) => document.querySelector(s);
const screen = $("#screen");
const out = $("#out");
const kb = $("#kb");
const closeBtn = $("#closeBtn");
const cover = $("#cover");
const term = createTerm(out, kb);
const { norm, VERDICTS } = ai;

let legends = [], cases = [], hokora = [];
let last = null;          // 마지막 판정 결과 (부적 출력용)
let stopFx = null;        // 현재 실행 중인 시각 효과
let hokoraVisited = false;
let guarding = false;     // 진괴 연출 중 캡처 대응

// ---------- 공통 ----------
const pad = (n, w = 2) => String(n).padStart(w, "0");
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

setInterval(() => { $("#clock").textContent = nowTime(); }, 1000);
$("#clock").textContent = nowTime();

// 화면 아무 곳이나 누르면 입력 포커스 유지
document.addEventListener("pointerup", () => setTimeout(() => kb.focus(), 0));
closeBtn.addEventListener("click", () => sound.beep(220, 0.15));

// 캡처 대응 (진괴 연출 중에만)
const hide = () => { if (guarding) cover.hidden = false; };
const unhide = () => { setTimeout(() => { cover.hidden = true; }, 700); };
window.addEventListener("blur", hide);
window.addEventListener("focus", unhide);
document.addEventListener("visibilitychange", () => (document.hidden ? hide() : unhide()));
window.addEventListener("keyup", (e) => {
  if (guarding && (e.key === "PrintScreen" || e.code === "PrintScreen")) {
    out.style.visibility = "hidden";
    cover.hidden = false;
    setTimeout(() => { out.style.visibility = ""; cover.hidden = true; }, 2500);
  }
});

function stopEffects() {
  if (stopFx) { stopFx(); stopFx = null; }
  closeBtn.style.transform = "";
}

// ---------- 祠 저장 (시연 세션 동안 유지) ----------
function saveHokora() { try { sessionStorage.setItem("ayashi-hokora", JSON.stringify(hokora)); } catch (e) {} }
function loadHokora(seed) {
  try { const s = sessionStorage.getItem("ayashi-hokora"); if (s) return JSON.parse(s); } catch (e) {}
  return seed;
}
function register(entry) {
  const no = Math.max(0, ...hokora.map((h) => h.no)) + 1;
  const e = { no, date: today(), ...entry };
  hokora.push(e);
  saveHokora();
  return no;
}

// ---------- 실행 ----------
async function run() {
  [legends, cases] = await Promise.all(["data/legends.json", "data/cases.json"].map((u) => fetch(u).then((r) => r.json())));
  hokora = loadHokora(await fetch("data/hokora.json").then((r) => r.json()));

  let powerOn = true;
  while (true) {
    if (powerOn) { await powerScreen(); await bios(); powerOn = false; }
    await connect();
    const r = await mainLoop();
    if (r === "bye") powerOn = true;
  }
}

async function powerScreen() {
  term.clear();
  screen.className = "screen";
  await term.print("怪し TERMINAL ─ 전원을 켜려면 아무 키나 누르십시오.", { cls: "dim", speed: 0 });
  await term.waitKey();
  sound.unlock();
}

async function bios() {
  term.clear();
  await term.print("AYASHI TERMINAL BIOS v1.846   (C) 1996 AYASHI-NET", { speed: 6 });
  const mem = term.line("");
  for (let k = 0; k <= 640; k += 32) { mem.textContent = `메모리 검사 ${k}K`; await term.sleep(35); }
  mem.textContent = "메모리 검사 640K OK";
  await term.print("모뎀 확인 ......... 9600bps HAYES 호환\n통신 프로그램 怪し 이야기 v2.0 적재 완료\n", { speed: 6 });
}

async function connect() {
  await term.print("ATZ", { cls: "cmd", speed: 40 });
  await term.print("OK", { cls: "dim", speed: 0 });
  await term.print("ATDT 01846", { cls: "cmd", speed: 60 });
  await sound.modemConnect("01846");
  await term.print("CONNECT 9600", { cls: "hi", speed: 10 });
  await term.sleep(300);

  const b = term.el("div", "banner");
  await term.print("怪し (AYASHI-NET)", { parent: b, cls: "banner-title", speed: 40 });
  await term.print("전국 괴이 전승 검색망 · 현재 접속자 1명", { parent: b, cls: "dim", speed: 10 });
  await term.print("\n서비스로 이동하려면  GO AYASHI  를 입력하십시오.", { speed: 14 });

  while (true) {
    const v = norm(await term.input("선택> "));
    if (v === "goayashi" || v === "go아야시") break;
    if (v) await term.print("알 수 없는 명령입니다. GO AYASHI 를 입력하십시오.", { cls: "err", speed: 8 });
  }
  sound.beep(1320, 0.06);
  await term.print("\n怪し (Ayashi) 괴이 검색 서비스입니다.\n겪으신 이상한 일을 짧게 적어 주십시오. 에도 시대 전승과 대조한 뒤 판정합니다.", { speed: 14 });
  await term.print("명령어: 祠 (자료실) · 부적 출력 · 도움말 · BYE (종료)", { cls: "dim", speed: 6 });
}

async function mainLoop() {
  while (true) {
    const raw = (await term.input("괴이 검색어를 입력하십시오: ", { phantom: true })).trim();
    const n = norm(raw);
    if (!n) continue;
    stopEffects();
    if (["祠", "호코라", "hokora", "자료실", "go祠", "gohokora"].includes(n)) await hokoraBoard();
    else if (["부적출력", "부적", "fuda", "札", "print"].includes(n)) await fuda();
    else if (["도움말", "help", "?", "h"].includes(n)) await help();
    else if (["cls", "지우기", "clear"].includes(n)) term.clear();
    else if (["bye", "종료", "off", "quit", "exit"].includes(n)) { await bye(); return "bye"; }
    else if ((await search(raw)) === "jin") return "jin";
  }
}

async function help() {
  await term.print(
    "┌ 도움말 ─────────────────────────\n" +
    "│ (아무 문장)  겪은 일을 검색해 전승과 대조·판정\n" +
    "│ 祠 / HOKORA  판정된 괴이 자료실\n" +
    "│ 부적 출력    마지막 판정을 札(부적)로 출력·저장\n" +
    "│ CLS          화면 지우기\n" +
    "│ BYE          접속 종료\n" +
    "│ 출력 중 Enter  남은 글을 한 번에 출력\n" +
    "└─────────────────────────────",
    { speed: 2 }
  );
}

async function bye() {
  await term.print("이용해 주셔서 감사합니다. 접속을 종료합니다.", { speed: 14 });
  await sound.hangup();
  await term.print("NO CARRIER", { cls: "nocarrier", speed: 0 });
  await term.sleep(1500);
}

// ---------- ① 검색 → 대조 ----------
function findCase(q) {
  const n = norm(q);
  return cases.find((c) => c.inputs.some((i) => norm(i) === n)) || null;
}

async function search(q) {
  term.resetSkip();
  await term.print(`\n[전승 대조] "${q}"`, { cls: "hi", speed: 6 });
  const dots = term.line("dim");
  dots.textContent = "에도 시대 전승 데이터베이스와 대조 중";
  for (let i = 0; i < 6; i++) { dots.textContent += "."; await term.sleep(140); }
  await term.print("검색 결과 1,846건", { cls: "dim", speed: 10 });

  const c = findCase(q);
  let legend = null, created = null, verdict = null;
  if (c) {
    legend = c.match_id ? legends.find((l) => l.id === c.match_id) || null : null;
    created = c.new || null;
    verdict = { verdict: c.verdict, reason: c.reason };
  } else {
    const cands = ai.prefilter(q, legends);
    const id = await ai.matchLegend(q, cands, legends);
    legend = id ? legends.find((l) => l.id === id) : null;
    if (!legend) created = await ai.createNew(q);
  }

  let subject;
  if (legend) {
    const picture = await showLegend(legend);
    if (!verdict) verdict = await ai.judge(legend, q);
    subject = { name_ko: legend.name_ko, name_ja: legend.name_ja, picture, isNew: false, source: `${legend.source_title} (${legend.source_year})`, legend_id: legend.id };
  } else if (created) {
    const picture = await showNew(created);
    if (!verdict) verdict = await ai.judge({ ...created, enryo_note: "" }, q);
    subject = { name_ko: created.name_ko, name_ja: created.name_ja, picture, isNew: true, source: "", legend_id: null };
  } else {
    await term.print("[대조 실패] 수록된 전승이 없습니다.\n신종 괴이 등록 심사는 AI 연동 후 이용할 수 있습니다. (현재 오프라인 모드)", { cls: "err", speed: 10 });
    return;
  }

  const isJin = verdict.verdict === "眞怪";
  const box = await showVerdict(verdict, isJin);
  const base = { ...subject, verdict: verdict.verdict, verdictKo: VERDICTS[verdict.verdict] };

  if (isJin) {
    await jinkai(box, base);
    return "jin";
  }
  const name = `${subject.name_ko}(${subject.name_ja})`;
  const no = register({ name, verdict: verdict.verdict, legend_id: subject.legend_id, note: verdict.reason[0] || "", isNew: subject.isNew });
  last = { ...base, no, jin: false };
  await term.print("\n이 괴이는 祠 (Hokora)에 모셔졌습니다.", { cls: "hi", speed: 22 });
  await term.print(`자료실 등록 번호 No.${no} · '부적 출력'을 입력하면 札를 받을 수 있습니다.`, { cls: "dim", speed: 6 });
}

// ---------- ② 전승 자료 열람 ----------
async function showLegend(l) {
  await term.print("[기록된 괴이] 이미 수록된 자료입니다", { cls: "tag-ok", speed: 8 });
  const post = term.el("div", "post");
  const head = term.el("div", "post-head", post);
  const idx = legends.indexOf(l) + 1;
  [`번호 ${pad(idx, 4)}`, `제목 ${l.name_ko}(${l.name_ja})`, `작성일 ${today()}`, `조회 ${100 + (hash(l.id) % 900)}`].forEach((t) => {
    const s = document.createElement("span"); s.textContent = t; head.appendChild(s);
  });
  const body = term.el("div", "post-body", post);
  await term.print(l.summary, { parent: body, speed: 20 }); // JSON 원문 그대로
  const src = term.el("div", "post-src", post);
  src.textContent = `출전: ${l.source_title}, ${l.source_year}년${l.source_page ? " " + l.source_page : ""}${l.region ? " · 지역: " + l.region : ""}`;

  const { canvas, usedImage } = await makePicture({ image: l.image, text: l.name_ja, seed: l.id });
  await reveal(term, canvas, {
    parent: post,
    filename: `${l.id.replace(/-/g, "").slice(0, 8).toUpperCase()}.GIF`,
    credit: usedImage ? `소장: ${l.image_credit}` : "원화 미확보 ─ 임시 도판 (한자 표기). 원화 확보 후 교체 예정"
  });
  stopFx = startEffect(l.effect_type, { body, post, screen });
  return canvas;
}

// ---------- ③ 신종 등록 ----------
async function showNew(n) {
  const sec = term.el("div", "newform");
  const warn = term.el("div", "tag-ai", sec);
  warn.textContent = "[미검증 개체] AI 생성 창작물이며 실재 전승이 아님";
  await term.print("[대조 실패] 수록된 전승이 없습니다. 신종 괴이 등록 신청서를 작성합니다.", { parent: sec, cls: "err", speed: 8 });
  const form = term.el("div", "form", sec);
  await term.print("── 신종 괴이 등록 신청서 ──", { parent: form, cls: "form-title", speed: 10 });
  const field = async (label, text, cls = "") => {
    const row = term.el("div", "form-row", form);
    const lb = document.createElement("span"); lb.className = "form-label"; lb.textContent = label; row.appendChild(lb);
    const v = document.createElement("div"); v.className = "form-value " + cls; row.appendChild(v);
    await term.print(text, { parent: v, speed: 18 });
  };
  await field("가칭", `${n.name_ko} (${n.name_ja})`, "hi");
  if (n.pun) await field("이름 풀이", n.pun, "dim");
  await field("해설", n.description, "archaic");
  await field("출몰 조건", n.conditions.map((c) => "· " + c).join("\n"));
  const { canvas, usedImage } = await makePicture({ image: n.image, text: n.name_ja, seed: n.name_ko });
  await reveal(term, canvas, {
    parent: form,
    filename: "NEWBORN.GIF",
    credit: usedImage ? "AI 생성 그림" : "AI 생성 그림 자리 ─ 임시 도판 (그림 생성 방식 결정 후 교체)"
  });
  await field("신청", `익명 · ${today()} 접수`, "dim");
  return canvas;
}

// ---------- ④ 엔료 판정 ----------
async function showVerdict(v, isJin) {
  const box = term.el("div", "verdict");
  await term.print("이노우에 엔료식 괴이 판정 결과 (井上円了式)", { parent: box, cls: "vt", speed: 14 });
  await term.sleep(400);
  await term.print(`판정: ${VERDICTS[v.verdict]} (${v.verdict})`, { parent: box, cls: "vv", speed: 60 });
  for (const r of v.reason) {
    const before = box.children.length;
    await term.print("· " + r, { parent: box, cls: "vr", speed: 20 });
    const ln = box.children[before];
    if (ln && r.includes("사람")) ln.innerHTML = esc(ln.textContent).replace(/사람/g, '<span class="saram">사람</span>');
  }
  if (isJin) return box;

  await term.sleep(300);
  const solved = term.el("div", "solved", box);
  solved.textContent = "[해결됨]";
  sound.beep(660, 0.08);

  // 해결된 뒤에도 작은 이상이 하나 남는다
  if (v.verdict === "僞怪") {
    setTimeout(() => {
      const s = [...box.querySelectorAll(".saram")];
      const t = s[s.length - 1];
      if (!t) return;
      t.textContent = "그것";
      setTimeout(() => { t.textContent = "사람"; }, 650);
    }, 2600);
  } else if (v.verdict === "誤怪") {
    setTimeout(() => { closeBtn.style.transform = "translateX(-148px)"; }, 2200);
  } else if (v.verdict === "假怪") {
    requestAnimationFrame(() => solved.classList.add("fading"));
  }
  return box;
}

// ---------- ⑤ 진괴 연출 ----------
const GLITCH = "▒░▓█#@%&ヰヱ怪祠ㅁㅎ¿§";
const rnd = (s) => s[Math.floor(Math.random() * s.length)];

function corrupt(root, ratio) {
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (tw.nextNode()) nodes.push(tw.currentNode);
  for (const n of nodes) {
    n.textContent = Array.from(n.textContent).map((ch) => (ch.trim() && Math.random() < ratio ? rnd(GLITCH) : ch)).join("");
  }
}
function shuffleText(root, ratio) {
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (tw.nextNode()) nodes.push(tw.currentNode);
  for (const n of nodes) {
    if (Math.random() > ratio) continue;
    const a = Array.from(n.textContent);
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    n.textContent = a.join("");
  }
}

async function jinkai(box, base) {
  guarding = true;
  out.normalize();
  // 1. 판정 출력이 깨지기 시작함
  sound.glitch(1.6);
  for (let i = 1; i <= 8; i++) { corrupt(box, 0.05 * i); await term.sleep(180); }
  // 2. 화면 글자가 뒤섞임
  screen.classList.add("jin");
  sound.glitch(2.0);
  for (let i = 0; i < 10; i++) { shuffleText(out, 0.25); await term.sleep(200); }
  await term.sleep(400);
  screen.classList.remove("jin");

  // 3. 프롬프트에 사용자가 치지 않은 명령어가 입력됨
  const p = term.input("괴이 검색어를 입력하십시오: ");
  await term.sleep(1200);
  await term.ghostType("GO 당신");
  await p;

  // 4. 사용자 기기의 현재 시각을 언급함
  const tl = term.line("jin-text");
  const h = new Date().getHours();
  for (let i = 0; i < 6; i++) {
    tl.textContent = `지금 ${nowTime()} 입니다. 당신 화면의 시계와 같습니까?`;
    await term.sleep(1000);
  }
  if (h >= 2 && h < 4) await term.print("마침 그 시각이군요.", { cls: "jin-text", speed: 90 });
  await term.print("방금 알림이 오지 않았습니까?", { cls: "jin-text", speed: 70 });
  await term.sleep(800);
  await term.print("\n이 괴이는 모실 수 없습니다. [기록 불가]", { cls: "err big", speed: 50 });

  const no = register({ name: "[기록 불가]", verdict: "眞怪", legend_id: null, note: "", isNew: base.isNew });
  last = { ...base, no, jin: true };
  await term.sleep(1200);

  // 5. 모뎀 끊김음과 NO CARRIER
  await sound.hangup();
  term.clear();
  await term.print("NO CARRIER", { cls: "nocarrier", speed: 0 });
  await term.sleep(2600);
  guarding = false;
  cover.hidden = true;
  term.clear();
  // 6. 접속 화면으로 (run 루프가 connect()를 다시 호출)
}

// ---------- ⑥ 祠 (Hokora) ----------
async function hokoraBoard() {
  if (!hokoraVisited) {
    await term.print("\n祠(호코라) ─ 길가의 작은 사당. 모셔지지 않은 것들을 모셔두는 곳입니다.", { cls: "hi", speed: 26 });
    hokoraVisited = true;
  }
  const board = term.el("div", "board");
  const row = (cells, cls = "") => {
    const r = term.el("div", "board-row " + cls, board);
    cells.forEach((c) => { const s = document.createElement("span"); s.textContent = c; r.appendChild(s); });
  };
  row(["번호", "괴이명", "판정", "등록일"], "board-head");
  for (const h of [...hokora].sort((a, b) => a.no - b.no)) {
    const jin = h.verdict === "眞怪";
    row([String(h.no), jin ? "[기록 불가]" : h.name, jin ? "──" : `${VERDICTS[h.verdict]}(${h.verdict})`, h.date], jin ? "jin-row" : "");
    await term.sleep(60);
  }
  while (true) {
    const v = (await term.input("열람할 번호 (Enter: 돌아가기): ")).trim();
    if (!v) return;
    const h = hokora.find((x) => String(x.no) === v);
    if (!h) { await term.print("해당 번호의 글이 없습니다.", { cls: "err", speed: 6 }); continue; }
    if (h.verdict === "眞怪") { sound.beep(180, 0.2); await term.print("[기록 불가] 이 글은 열람할 수 없습니다.", { cls: "err", speed: 30 }); continue; }
    const l = h.legend_id ? legends.find((x) => x.id === h.legend_id) : null;
    await term.print(
      `── No.${h.no} ${h.name}\n판정: ${VERDICTS[h.verdict]} (${h.verdict}) · 등록 ${h.date}` +
      (h.note ? `\n근거: ${h.note}` : "") +
      (l ? `\n출전: ${l.source_title}, ${l.source_year}년` : h.isNew ? "\n[미검증 개체] AI 생성 창작물" : ""),
      { speed: 8 }
    );
  }
}

// ---------- ⑦ 札 (Fuda) ----------
async function fuda() {
  if (!last) { await term.print("출력할 판정 결과가 없습니다. 먼저 괴이를 검색하십시오.", { cls: "err", speed: 8 }); return; }
  await term.print("札 (Fuda) 부적 출력을 시작합니다. 도트 프린터 준비 중...", { speed: 12 });
  const canvas = await drawFuda({ ...last, date: today() });
  await printOut(term, canvas, `fuda_${last.no || "x"}.png`);
  await term.print("출력 완료. 이미지 파일로 저장했습니다.", { cls: "hi", speed: 10 });
}

run();
