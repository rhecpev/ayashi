// 怪し (Ayashi) 메인 흐름: ① 접속·검색 → ②/③ → ④ 판정 → ⑤ 진괴 / ⑥ 祠 / ⑦ 札
import { createTerm } from "./term.js";
import * as sound from "./sound.js";
import { norm, VERDICTS, matchLegend, judge } from "./match.js";
import { makePicture, reveal } from "./dither.js";
import { startEffect } from "./effects.js";
import { drawFuda, printOut } from "./fuda.js";
import { VERSION, BUILD } from "./version.js";
import { runSignature } from "./signature.js";

const $ = (s) => document.querySelector(s);
const screen = $("#screen");
const out = $("#out");
const kb = $("#kb");
const closeBtn = $("#closeBtn");
const cover = $("#cover");
const term = createTerm(out, kb);

let legends = [], cases = [], hokora = [];
let last = null;          // 마지막 판정 결과 (부적 출력용)
let stopFx = null;        // 현재 실행 중인 시각 효과
let hokoraVisited = false;
let guarding = false;     // 진괴 연출 중 캡처 대응
const queries = [];       // 이번 접속에서 입력한 검색어 (진괴 연출에 사용)

// ---------- 공통 ----------
const pad = (n, w = 2) => String(n).padStart(w, "0");
const today = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const nowTime = () => { const d = new Date(); return `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`; };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };

$("#ver").textContent = `${VERSION} (${BUILD})`;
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

let scareToken = 0;       // 판정 뒤 연출 취소용
let scareCleanups = [];
function stopEffects() {
  if (stopFx) { stopFx(); stopFx = null; }
  scareToken++;
  scareCleanups.forEach((fn) => { try { fn(); } catch (e) {} });
  scareCleanups = [];
  closeBtn.style.transform = "";
}

// ---------- 祠 기록: 메모리에만 둔다 (새로고침하면 비워짐) ----------
function saveHokora() {}
// 같은 괴이인지 판단하는 키: 전승은 id, 신종은 이름
const hokoraKey = (h) => h.legend_id || `new:${h.name_ja || h.name_ko}`;
function loadHokora() {
  // 이전 버전이 저장해 둔 기록도 지운다
  try { sessionStorage.removeItem("ayashi-hokora"); sessionStorage.removeItem("ayashi-hokora-v2"); } catch (e) {}
  return [];
}
/**
 * 판정 결과를 祠에 등록. 札를 다시 그릴 수 있도록 그림 정보(img)도 함께 저장. 번호는 No.1846부터.
 * 이미 모셔진 괴이면 새로 추가하지 않고, 처음 번호를 유지한 채 최신 검색 내용으로 갱신한다.
 */
function register(entry) {
  const key = hokoraKey(entry);
  const i = hokora.findIndex((h) => hokoraKey(h) === key);
  if (i >= 0) {
    const no = hokora[i].no;
    hokora[i] = { ...entry, no, date: today() };
    fudaCache.delete(no);
    saveHokora();
    return no;
  }
  const no = Math.max(1845, ...hokora.map((h) => h.no)) + 1;
  hokora.push({ no, date: today(), ...entry });
  saveHokora();
  return no;
}

// ---------- 실행 ----------
async function run() {
  [legends, cases] = await Promise.all(["data/legends.json", "data/cases.json"].map((u) => fetch(u).then((r) => r.json())));
  hokora = loadHokora();

  let powerOn = true, afterJin = false;
  while (true) {
    if (powerOn) { await powerScreen(); await bios(); powerOn = false; }
    await connect(afterJin);
    const r = await mainLoop();
    afterJin = r === "jin";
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

/** 진괴 뒤: 접속자 수가 와라락 깨지다가 점점 늘어난다 (요괴들이 접속한 것처럼) */
const SWARM = "0123456789怪鬼祠ㅁㅎ#%?█";
function startSwarm(cnt) {
  cnt.classList.add("swarm");
  const t0 = performance.now();
  let n = 1;
  const id = setInterval(() => {
    if (!cnt.isConnected) { clearInterval(id); return; }
    const el = performance.now() - t0;
    if (el < 2600) { // 1단계: 랜덤 문자로 와라락
      cnt.textContent = Array.from({ length: 1 + Math.floor(Math.random() * 4) }, () => rnd(SWARM)).join("");
      sound.key();
      return;
    }
    if (Math.random() < 0.07) { // 가끔 깨진 글자로 번쩍
      cnt.textContent = Array.from({ length: String(n).length + 1 }, () => rnd(SWARM)).join("");
      return;
    }
    n += 1 + Math.floor(Math.random() * Math.min(40, (el - 2600) / 1500)); // 시간이 지날수록 빨리 늘어남
    cnt.textContent = n.toLocaleString();
    sound.key();
  }, 70);
}

async function connect(afterJin = false) {
  await term.print("ATZ", { cls: "cmd", speed: 40 });
  await term.print("OK", { cls: "dim", speed: 0 });
  await term.print("ATDT 01846", { cls: "cmd", speed: 60 });
  await sound.modemConnect("01846");
  await term.print("CONNECT 9600", { cls: "hi", speed: 10 });
  await term.sleep(300);

  const b = term.el("div", "banner");
  await term.print("怪し (AYASHI-NET)", { parent: b, cls: "banner-title", speed: 40 });
  await term.print("전국 괴이 전승 검색망 · 현재 접속자 ", { parent: b, cls: "dim", speed: 10 });
  const users = b.lastElementChild;
  const cnt = document.createElement("span");
  cnt.className = "users";
  cnt.textContent = "1";
  users.append(cnt, "명");
  if (afterJin) startSwarm(cnt);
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
    else {
      queries.push(raw);
      term.pace = 2; // 검색 결과·그림·판정은 절반 속도로
      let r;
      try { r = await search(raw); } finally { term.pace = 1; }
      if (r === "jin") return "jin";
    }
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
    legend = matchLegend(q, legends);
  }

  let subject;
  if (legend) {
    const picture = await showLegend(legend);
    if (!verdict) verdict = judge(legend);
    subject = { name_ko: legend.name_ko, name_ja: legend.name_ja, picture, isNew: false, source: `${legend.source_title} (${legend.source_year})`, legend_id: legend.id,
      img: { image: legend.image, text: legend.name_ja, seed: legend.id } };
  } else if (created) {
    const picture = await showNew(created);
    subject = { name_ko: created.name_ko, name_ja: created.name_ja, picture, isNew: true, source: "", legend_id: null,
      img: { image: created.image, text: created.name_ja, seed: created.name_ko } };
  } else {
    await term.print("[대조 실패] 수록된 전승이 없습니다.\n신종 괴이 등록 신청이 접수되었습니다. 심사가 끝나면 祠 (Hokora)에 게시됩니다.", { cls: "err", speed: 10 });
    return;
  }

  const isJin = verdict.verdict === "眞怪";
  const box = await showVerdict(verdict, isJin, subject.legend_id || `new:${subject.name_ja}`);
  const base = { ...subject, verdict: verdict.verdict, verdictKo: VERDICTS[verdict.verdict] };

  if (isJin) {
    await jinkai(box, base);
    return "jin";
  }
  const entry = hokoraEntry(base, verdict, false, q);
  const existed = hokora.some((h) => hokoraKey(h) === hokoraKey(entry));
  const no = register(entry);
  last = { ...base, no, jin: false };
  await term.print(existed ? "\n이 괴이는 이미 祠 (Hokora)에 모셔져 있습니다. 기록을 새로 고쳤습니다." : "\n이 괴이는 祠 (Hokora)에 모셔졌습니다.", { cls: "hi", speed: 22 });
  await term.print(`등록 번호 No.${no} · '祠'에서 札와 함께 볼 수 있고, '부적 출력'으로 저장할 수 있습니다.`, { cls: "dim", speed: 6 });
}

// ---------- ② 전승 자료 열람 ----------
async function showLegend(l) {
  await term.print("[기록된 괴이] 이미 수록된 자료입니다", { cls: "tag-ok", speed: 8 });
  const post = term.el("div", "post");
  const title = term.el("div", "post-title", post);
  title.textContent = l.name_ko;
  const sub = document.createElement("small");
  sub.textContent = `${l.name_ja} · ${l.reading}`;
  title.appendChild(sub);
  const head = term.el("div", "post-head", post);
  const idx = legends.indexOf(l) + 1;
  [`자료실 No.${pad(idx, 4)}`, `작성일 ${today()}`, `조회 ${100 + (hash(l.id) % 900)}`].forEach((t) => {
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
    credit: usedImage ? `원화: ${l.image_credit}` : "원화 미확보 ─ 임시 도판 (한자 표기)"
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
    credit: usedImage ? "AI 생성 그림 ─ 세키엔 목판화풍 (실재 원화 아님)" : "AI 생성 그림 자리 ─ 임시 도판"
  });
  await field("신청", `익명 · ${today()} 접수`, "dim");
  return canvas;
}

// ---------- ④ 엔료 판정 ----------
async function showVerdict(v, isJin, key) {
  const box = term.el("div", "verdict");
  // 판정문은 글자마다 타자 소리
  await term.print("이노우에 엔료식 괴이 판정 결과 (井上円了式)", { parent: box, cls: "vt", speed: 14, tick: true });
  await term.sleep(400);
  await term.print(`판정: ${VERDICTS[v.verdict]} (${v.verdict})`, { parent: box, cls: "vv", speed: 60, tick: true });
  for (const r of v.reason) {
    const before = box.children.length;
    await term.print("· " + r, { parent: box, cls: "vr", speed: 20, tick: true });
    const ln = box.children[before];
    if (ln && r.includes("사람")) ln.innerHTML = esc(ln.textContent).replace(/사람/g, '<span class="saram">사람</span>');
  }
  if (isJin) return box;

  await term.sleep(300);
  const solved = term.el("div", "solved", box);
  solved.textContent = "[해결됨]";
  sound.beep(660, 0.08);

  // 해결된 뒤에도 이상이 남는다: 요괴별 고유 연출 → 판정별 연출. 다음 입력이 오면 즉시 정리된다.
  const tok = ++scareToken;
  const alive = () => tok === scareToken;
  const c = {
    screen, out, term, sound, alive,
    status: $(".statusbar > span"),
    cleanup: (fn) => scareCleanups.push(fn),
    sleep: (ms) => term.sleep(ms)
  };
  (async () => {
    await term.sleep(1200);
    if (!alive()) return;
    await runSignature(key, c);
    if (!alive()) return;
    await term.sleep(600);
    if (alive()) await verdictScare(v, box, solved, c);
  })();
  return box;
}

/** 판정별로 남는 이상 (바뀌는 부분은 빨간 굵은 글씨로 드러나게) */
async function verdictScare(v, box, solved, c) {
  const { sleep, alive } = c;
  const vv = box.querySelector(".vv");
  if (v.verdict === "僞怪") {
    const s = [...box.querySelectorAll(".saram")];
    sound.thump();
    s.forEach((t) => { t.textContent = "그것"; t.classList.add("alert"); });
    c.cleanup(() => s.forEach((t) => { t.textContent = "사람"; t.classList.remove("alert"); }));
    await sleep(1800);
    s.forEach((t) => { t.textContent = "사람"; t.classList.remove("alert"); });
    await sleep(1400);
    if (!alive()) return;
    const echo = term.el("div", "vr alert", box);
    echo.textContent = "· 그런데 이 판정문을 읽고 있는 당신은, 사람입니까?";
    c.cleanup(() => echo.remove());
    sound.glitch(0.2);
    await sleep(2200);
    echo.classList.add("vanish");
    await sleep(900);
    echo.remove();
  } else if (v.verdict === "誤怪") {
    closeBtn.classList.add("alert-btn");
    c.cleanup(() => closeBtn.classList.remove("alert-btn"));
    sound.beep(140, 0.15);
    await sleep(900);
    if (!alive()) return;
    closeBtn.style.transform = "translateX(-148px)";
    sound.glitch(0.25);
    await sleep(1200);
    closeBtn.classList.remove("alert-btn");
    await sleep(1500);
    if (!alive()) return;
    const orig = vv.textContent;
    vv.textContent = orig + "  ─ 정말 착각이었습니까?";
    vv.classList.add("alert");
    c.cleanup(() => { vv.textContent = orig; vv.classList.remove("alert"); });
    sound.thump();
    await sleep(1600);
    vv.textContent = orig;
    vv.classList.remove("alert");
  } else if (v.verdict === "假怪") {
    solved.classList.add("fading");
    await sleep(5000);
    if (!alive()) return;
    screen.classList.add("edge-pulse");
    c.cleanup(() => screen.classList.remove("edge-pulse"));
    solved.textContent = "[해결됨?]";
    solved.classList.add("alert-tag");
    sound.thump();
    await sleep(2600);
    screen.classList.remove("edge-pulse");
  }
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

async function flash(times = 1) {
  for (let i = 0; i < times; i++) {
    screen.classList.add("flash");
    sound.thump();
    await term.sleep(70);
    screen.classList.remove("flash");
    await term.sleep(110);
  }
}

async function jinkai(box, base) {
  guarding = true;
  term.pace = 1;
  out.normalize();
  const stopDrone = sound.drone();
  await term.sleep(1800); // 판정 직후의 정적

  // 1. 판정 출력이 깨지기 시작함
  box.classList.add("jin-box");
  sound.glitch(2.2);
  for (let i = 1; i <= 10; i++) {
    corrupt(box, 0.05 * i);
    if (i % 4 === 0) await flash();
    await term.sleep(200);
  }

  // 2. 화면 글자가 뒤섞임
  screen.classList.add("jin");
  sound.glitch(2.6);
  for (let i = 0; i < 12; i++) {
    shuffleText(out, 0.3);
    if (i % 4 === 0) await flash();
    await term.sleep(180);
  }
  screen.classList.remove("jin");

  // 2-1. 이번 접속에서 입력한 검색어들이 되돌아온다
  await term.print("", { speed: 0 });
  for (const q of queries) await term.print(`> ${q}`, { cls: "jin-echo", speed: 22 });
  await term.sleep(600);
  await term.print("당신이 찾던 것들입니다. 이번에는 그것이 당신을 찾고 있습니다.", { cls: "jin-text", speed: 70 });
  await term.sleep(900);

  // 3. 프롬프트에 사용자가 치지 않은 명령어가 입력됨
  const p = term.input("괴이 검색어를 입력하십시오: ");
  await term.sleep(1600);
  await term.ghostType("GO 당신", 280);
  await p;
  await flash(2);
  await term.print("찾았습니다.", { cls: "jin-text big", speed: 160 });
  await term.sleep(1200);

  // 4. 사용자 기기의 현재 시각을 언급함 (실시간)
  const tl = term.line("jin-text");
  const h = new Date().getHours();
  for (let i = 0; i < 6; i++) {
    tl.textContent = `지금은 ${nowTime()} 입니다. 당신 화면 구석의 시계와 같은 시각입니다.`;
    sound.beep(1800, 0.015);
    await term.sleep(1000);
  }
  if (h >= 2 && h < 4) await term.print("마침 그 시각이군요.", { cls: "jin-text", speed: 120 });
  await term.print("이 화면을 보고 있는 사람은 지금 몇 명입니까?", { cls: "jin-text", speed: 90 });
  await term.sleep(1800);
  await term.print("한 명 더 있습니다.", { cls: "jin-text big", speed: 220 });
  await flash(3);
  await term.sleep(1000);

  // 출력 문구 (화면 전체에 찍힘)
  await term.print("\n이 괴이는 모실 수 없습니다. [기록 불가]", { cls: "err big", speed: 60 });
  const stamp = document.createElement("div");
  stamp.className = "jin-stamp";
  stamp.innerHTML = "이 괴이는 모실 수 없습니다.<b>[기록 불가]</b>";
  screen.appendChild(stamp);
  sound.glitch(1.2);
  await term.sleep(3800);

  const no = register(hokoraEntry(base, { verdict: "眞怪", reason: [] }, true, queries[queries.length - 1] || ""));
  last = { ...base, no, jin: true };

  // 5. 모뎀 끊김음과 NO CARRIER
  stopDrone();
  stamp.remove();
  await sound.hangup();
  term.clear();
  await term.print("NO CARRIER", { cls: "nocarrier", speed: 0 });
  await term.sleep(2600);
  guarding = false;
  cover.hidden = true;
  term.clear();
  // 6. 접속 화면으로 (run 루프가 connect()를 다시 호출)
}

// ---------- ⑥ 祠 (Hokora): 검색·판정한 괴이만, 札 카드 도감으로 ----------
function hokoraEntry(base, verdict, jin, query) {
  return {
    name_ko: base.name_ko, name_ja: base.name_ja,
    verdict: verdict.verdict, reason: verdict.reason || [],
    legend_id: base.legend_id, isNew: base.isNew, source: base.source,
    img: base.img, query, jin
  };
}

const fudaCache = new Map(); // no → 札 이미지(dataURL)
async function fudaImage(h) {
  if (fudaCache.has(h.no)) return fudaCache.get(h.no);
  const { canvas: picture } = await makePicture(h.img || { text: h.name_ja, seed: h.name_ko });
  const c = await drawFuda({ ...h, picture, verdictKo: VERDICTS[h.verdict], jin: h.verdict === "眞怪" });
  const url = c.toDataURL("image/png");
  fudaCache.set(h.no, url);
  return url;
}

function closeModal() {
  const m = screen.querySelector(".modal");
  if (m) m.remove();
  kb.focus();
}
window.addEventListener("keydown", (e) => { if (e.key === "Escape") closeModal(); });

async function openCard(h) {
  if (h.verdict === "眞怪") {
    sound.beep(180, 0.2);
    await term.print("[기록 불가] 이 札는 열람할 수 없습니다.", { cls: "err", speed: 30 });
    return;
  }
  closeModal();
  const url = await fudaImage(h);
  const l = h.legend_id ? legends.find((x) => x.id === h.legend_id) : null;
  const m = document.createElement("div");
  m.className = "modal";
  m.innerHTML = `
    <div class="modal-box">
      <img class="modal-fuda" src="${url}" alt="">
      <div class="modal-info">
        <div class="modal-no">祠 No.${h.no} · ${esc(h.date)}</div>
        <div class="modal-name">${esc(h.name_ko)}<small>${esc(h.name_ja)}</small></div>
        <div class="modal-verdict">${VERDICTS[h.verdict]} (${h.verdict})</div>
        ${h.query ? `<div class="modal-label">검색한 내용</div><div class="modal-text">“${esc(h.query)}”</div>` : ""}
        <div class="modal-label">판정 근거</div>
        <div class="modal-text">${h.reason.map((r) => "· " + esc(r)).join("<br>")}</div>
        <div class="modal-label">${h.isNew ? "구분" : "출전"}</div>
        <div class="modal-text">${h.isNew ? "[미검증 개체] AI 생성 창작물이며 실재 전승이 아님" : esc(l ? `${l.source_title}, ${l.source_year}년` : h.source)}</div>
        <div class="modal-actions">
          <a class="btn" download="fuda_${h.no}.png" href="${url}">札 저장 (PNG)</a>
          <button class="btn" type="button" data-close>닫기 [ESC]</button>
        </div>
      </div>
    </div>`;
  m.addEventListener("click", (e) => { if (e.target === m || e.target.closest("[data-close]")) closeModal(); });
  screen.appendChild(m);
  sound.beep(990, 0.04);
}

async function hokoraBoard() {
  if (!hokoraVisited) {
    await term.print("\n祠(호코라) ─ 길가의 작은 사당. 모셔지지 않은 것들을 모셔두는 곳입니다.", { cls: "hi", speed: 26 });
    hokoraVisited = true;
  }
  if (!hokora.length) {
    await term.print("아직 모셔진 괴이가 없습니다. 겪은 일을 검색해 판정을 받으면 札와 함께 이곳에 모셔집니다.", { cls: "dim", speed: 10 });
    return;
  }
  const dex = term.el("div", "dex");
  for (const h of [...hokora].sort((a, b) => a.no - b.no)) {
    const jin = h.verdict === "眞怪";
    const card = document.createElement("button");
    card.type = "button";
    card.className = "dex-card" + (jin ? " jin-card" : "");
    card.innerHTML = `
      <div class="dex-img"><img alt=""></div>
      <div class="dex-no">No.${h.no}</div>
      <div class="dex-name">${jin ? "[기록 불가]" : esc(h.name_ko)}</div>
      <div class="dex-verdict">${jin ? "──" : `${VERDICTS[h.verdict]} · ${h.verdict}`}</div>`;
    card.addEventListener("click", () => openCard(h));
    dex.appendChild(card);
    card.querySelector("img").src = await fudaImage(h);
    term.scroll();
    await term.sleep(120);
  }
  await term.print("카드를 클릭하거나 번호를 입력하면 札를 크게 볼 수 있습니다.", { cls: "dim", speed: 6 });
  while (true) {
    const v = (await term.input("열람할 번호 (Enter: 돌아가기): ")).trim().replace(/^no\.?/i, "");
    closeModal();
    if (!v) return;
    const h = hokora.find((x) => String(x.no) === v);
    if (!h) { await term.print("해당 번호의 札가 없습니다.", { cls: "err", speed: 6 }); continue; }
    await openCard(h);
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
