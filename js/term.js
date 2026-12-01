// 터미널 출력·입력
import * as sound from "./sound.js";

const PHANTOM = ["怪", "ㅎ", "あ", "祠", "。", "ㅁ", "札", "人", "ㅅ", "目"];

export function createTerm(out, kb) {
  let skip = false;
  let waiting = null;
  let pace = 1; // 출력 지연 배수 (2 = 절반 속도). 검색 결과 동안 app.js가 2로 올림
  const BASE = 2; // 모든 글자 출력에 공통으로 곱하는 지연 배수 (타이핑 속도 전체 조절)
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const scroll = () => { out.scrollTop = out.scrollHeight; };

  // 출력 중 Enter/Space → 남은 글자를 한 번에 출력
  kb.addEventListener("keydown", (e) => {
    if (!waiting) {
      if (e.key === "Enter" || e.key === " ") skip = true;
      e.preventDefault();
    }
  });
  kb.addEventListener("input", () => { if (!waiting) kb.value = ""; });

  function line(cls = "", parent = out) {
    const d = document.createElement("div");
    d.className = "ln " + cls;
    parent.appendChild(d);
    scroll();
    return d;
  }

  async function type(el, text, speed = 14, tick = false) {
    const chars = Array.from(text);
    for (let i = 0; i < chars.length; i++) {
      if (skip || !speed) { el.append(chars.slice(i).join("")); break; }
      el.append(chars[i]);
      if (tick && chars[i].trim()) sound.tak();
      if (i % 3 === 0) scroll();
      await sleep((chars[i] === " " ? speed / 2 : speed) * pace * BASE);
    }
    scroll();
  }

  /** 여러 줄을 타자기 방식으로 출력 */
  /** tick: true면 글자마다 타자 소리 */
  async function print(text = "", { cls = "", speed = 14, parent = out, tick = false } = {}) {
    for (const t of String(text).split("\n")) {
      const d = line(cls, parent);
      if (t === "") d.innerHTML = "&nbsp;";
      else await type(d, t, speed, tick);
    }
  }

  function el(tag, cls, parent = out) {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    parent.appendChild(e);
    scroll();
    return e;
  }

  /** 한 줄 입력. 한글 IME를 위해 숨겨진 input의 값을 화면에 비춤 */
  function input(prompt, { phantom = false, cls = "" } = {}) {
    skip = false;
    const d = line("input " + cls);
    const p = document.createElement("span"); p.className = "prompt"; p.textContent = prompt;
    const t = document.createElement("span"); t.className = "typed";
    const c = document.createElement("span"); c.className = "cursor"; c.textContent = "_";
    d.append(p, t, c);
    kb.value = "";
    kb.focus();

    return new Promise((resolve) => {
      let ph = null;
      const upd = () => { t.textContent = kb.value; scroll(); };
      const finish = () => {
        kb.removeEventListener("input", upd);
        kb.removeEventListener("keydown", onKey);
        clearTimeout(ph);
        const v = kb.value;
        kb.value = "";
        c.remove();
        t.textContent = v;
        waiting = null;
        resolve(v);
      };
      const onKey = (e) => {
        if (e.key === "Enter" && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); finish(); }
        else if (e.key.length === 1 || e.key === "Backspace") sound.key();
      };
      kb.addEventListener("input", upd);
      kb.addEventListener("keydown", onKey);
      waiting = { finish, upd, cursor: c };

      // 가끔 치지 않은 글자가 한 자 섞였다 사라짐
      if (phantom) {
        const tick = () => {
          if (waiting && waiting.cursor === c) {
            const s = document.createElement("span");
            s.className = "phantom";
            s.textContent = PHANTOM[Math.floor(Math.random() * PHANTOM.length)];
            c.before(s);
            setTimeout(() => s.remove(), 260 + Math.random() * 200);
          }
          ph = setTimeout(tick, 9000 + Math.random() * 14000);
        };
        ph = setTimeout(tick, 5000 + Math.random() * 7000);
      }
    });
  }

  /** 사용자가 치지 않은 입력을 대신 쳐 넣고 제출 */
  async function ghostType(text, speed = 110) {
    if (!waiting) return;
    for (const ch of Array.from(text)) {
      kb.value += ch;
      waiting.upd();
      sound.key();
      await sleep(speed + Math.random() * 80);
    }
    await sleep(500);
    waiting.finish();
  }

  async function waitKey() {
    skip = false;
    kb.focus();
    return new Promise((resolve) => {
      const h = (e) => { e.preventDefault(); kb.removeEventListener("keydown", h); window.removeEventListener("pointerdown", h); resolve(); };
      kb.addEventListener("keydown", h);
      window.addEventListener("pointerdown", h);
    });
  }

  return {
    out, line, print, el, input, ghostType, waitKey, sleep, scroll,
    clear() { out.innerHTML = ""; },
    resetSkip() { skip = false; },
    get pace() { return pace; },
    set pace(v) { pace = v; },
    get skipping() { return skip; },
    get cursor() { return waiting ? waiting.cursor : null; }
  };
}
