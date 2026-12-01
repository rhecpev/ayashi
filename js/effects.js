// effect_type별 약한 시각 효과. start()는 stop 함수를 돌려준다.
const SHIFT_WORDS = ["그것", "당신", "누군가", "이 방", "지금"];

export function startEffect(type, { body, post, screen }) {
  const timers = [];
  const every = (ms, fn) => timers.push(setInterval(fn, ms));
  let cleanup = () => {};

  switch (type) {
    case "sound": // 글자가 미세하게 떨림
      body.classList.add("fx-sound");
      cleanup = () => body.classList.remove("fx-sound");
      break;

    case "fire": // 화면 가장자리 깜빡임
      screen.classList.add("fx-fire");
      cleanup = () => screen.classList.remove("fx-fire");
      break;

    case "water": // 텍스트 아래쪽이 번짐
      body.classList.add("fx-water");
      cleanup = () => body.classList.remove("fx-water");
      break;

    case "shift": { // 다시 보면 문장 일부가 바뀌어 있음 (잠시 뒤 원래대로)
      body.normalize();
      let restore = null;
      every(6500, () => {
        if (restore) { restore(); restore = null; return; }
        const nodes = [];
        const tw = document.createTreeWalker(body, NodeFilter.SHOW_TEXT);
        while (tw.nextNode()) if (/[가-힣]{2,}/.test(tw.currentNode.textContent)) nodes.push(tw.currentNode);
        if (!nodes.length) return;
        const n = nodes[Math.floor(Math.random() * nodes.length)];
        const words = n.textContent.match(/[가-힣]{2,}/g);
        const w = words[Math.floor(Math.random() * words.length)];
        const orig = n.textContent;
        const at = orig.indexOf(w);
        // 바뀐 단어는 빨간 굵은 글씨로
        const frag = document.createElement("span");
        const mark = document.createElement("span");
        mark.className = "alert";
        mark.textContent = SHIFT_WORDS[Math.floor(Math.random() * SHIFT_WORDS.length)];
        frag.append(orig.slice(0, at), mark, orig.slice(at + w.length));
        n.replaceWith(frag);
        restore = () => { frag.replaceWith(document.createTextNode(orig)); };
      });
      cleanup = () => { if (restore) restore(); };
      break;
    }

    case "object": { // 화면 요소가 조금씩 움직임
      const parts = [...post.querySelectorAll(".post-head span, .post-src, .gif")];
      const off = new Map();
      every(1800, () => {
        const p = parts[Math.floor(Math.random() * parts.length)];
        if (!p) return;
        const [x, y] = off.get(p) || [0, 0];
        const nx = Math.max(-6, Math.min(6, x + Math.round(Math.random() * 4 - 2)));
        const ny = Math.max(-3, Math.min(3, y + Math.round(Math.random() * 2 - 1)));
        off.set(p, [nx, ny]);
        p.style.transform = `translate(${nx}px, ${ny}px)`;
        p.style.display = p.classList.contains("gif") ? "" : "inline-block";
      });
      cleanup = () => parts.forEach((p) => { p.style.transform = ""; });
      break;
    }

    case "presence": { // 커서 근처에 무언가 따라옴
      const g = document.createElement("div");
      g.className = "presence";
      g.textContent = "人";
      document.body.appendChild(g);
      let mx = null, my = null, gx = innerWidth / 2, gy = innerHeight / 2, lastMove = 0, raf;
      const mv = (e) => { mx = e.clientX; my = e.clientY; lastMove = Date.now(); };
      window.addEventListener("pointermove", mv);
      const loop = () => {
        let tx = mx, ty = my;
        if (mx === null || Date.now() - lastMove > 3000) {
          const c = document.querySelector(".cursor");
          if (c) { const r = c.getBoundingClientRect(); tx = r.right + 18; ty = r.top - 6; }
        } else { tx += 26; ty += 22; }
        if (tx !== null) { gx += (tx - gx) * 0.025; gy += (ty - gy) * 0.025; }
        g.style.transform = `translate(${gx}px, ${gy}px)`;
        raf = requestAnimationFrame(loop);
      };
      loop();
      cleanup = () => { cancelAnimationFrame(raf); window.removeEventListener("pointermove", mv); g.remove(); };
      break;
    }
  }

  return () => { timers.forEach(clearInterval); cleanup(); };
}
