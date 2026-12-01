// 요괴별 고유 공포 연출 (판정 직후, 판정별 연출보다 먼저 실행)
// key: 전승 id 또는 "new:한자이름"
// c: { screen, out, status, term, sound, alive(), cleanup(fn), sleep(ms) }

const SIGS = {
  // 로쿠로쿠비: 화면 위에서 목이 늘어나 머리가 내려왔다가 말려 올라간다
  rokurokubi: async (c) => {
    const neck = document.createElement("div");
    neck.className = "sig-neck";
    const head = document.createElement("div");
    head.className = "sig-head";
    head.textContent = "女";
    neck.appendChild(head);
    c.screen.appendChild(neck);
    c.cleanup(() => neck.remove());
    c.sound.stretch(2.6);
    neck.animate([{ height: "0%" }, { height: "72%" }], { duration: 2600, easing: "cubic-bezier(.5,0,.8,.6)", fill: "forwards" });
    await c.sleep(2700);
    if (!c.alive()) return;
    head.textContent = "見"; // 이쪽을 본다
    head.classList.add("look");
    c.sound.thump();
    await c.sleep(1500);
    if (!c.alive()) return;
    c.sound.whoosh(0.35);
    neck.animate([{ height: "72%" }, { height: "0%" }], { duration: 280, easing: "ease-in", fill: "forwards" });
    await c.sleep(320);
    neck.remove();
  },

  // 덴구: 큰 날개 그림자가 글자 위를 두 번 가로지르고, 화면이 들어 올려지듯 출렁인다
  tengu: async (c) => {
    for (const [dur, top, scale] of [[1400, "18%", 1], [900, "38%", 1.6]]) {
      const w = document.createElement("div");
      w.className = "sig-wings";
      w.style.top = top;
      w.style.setProperty("--s", scale);
      c.screen.appendChild(w);
      c.cleanup(() => w.remove());
      c.sound.whoosh(dur / 1000);
      w.animate([{ transform: `translateX(-60vw) scale(${scale})` }, { transform: `translateX(110vw) scale(${scale})` }], { duration: dur, easing: "ease-in-out", fill: "forwards" });
      await c.sleep(dur + 250);
      w.remove();
      if (!c.alive()) return;
    }
    // 들어 올려짐
    c.screen.animate(
      [{ transform: "translateY(0)" }, { transform: "translateY(-14px)" }, { transform: "translateY(4px)" }, { transform: "translateY(0)" }],
      { duration: 900, easing: "ease-out" }
    );
    c.sound.thump();
    await c.sleep(900);
  },

  // 유키온나: 눈이 내리고 서리가 끼며, 하얀 여인의 형체가 떠올랐다 사라진다
  "yuki-onna": async (c) => {
    const snow = document.createElement("canvas");
    snow.className = "sig-snow";
    const r = c.screen.getBoundingClientRect();
    snow.width = r.width; snow.height = r.height;
    c.screen.appendChild(snow);
    c.screen.classList.add("sig-frost");
    const ghost = document.createElement("div");
    ghost.className = "sig-snowwoman";
    ghost.textContent = "女";
    c.screen.appendChild(ghost);
    let raf;
    c.cleanup(() => { cancelAnimationFrame(raf); snow.remove(); ghost.remove(); c.screen.classList.remove("sig-frost"); });

    const g = snow.getContext("2d");
    const flakes = Array.from({ length: 160 }, () => ({ x: Math.random() * r.width, y: Math.random() * -r.height, v: 0.6 + Math.random() * 1.8, s: 1 + Math.random() * 2.5, d: Math.random() * 6 }));
    const t0 = performance.now();
    const tick = (now) => {
      const wind = Math.sin((now - t0) / 700) * 1.2 + 0.8;
      g.clearRect(0, 0, r.width, r.height);
      g.fillStyle = "rgba(240,245,255,.85)";
      for (const f of flakes) {
        f.y += f.v; f.x += wind + Math.sin((now / 400) + f.d) * 0.4;
        if (f.y > r.height) { f.y = -10; f.x = Math.random() * r.width; }
        if (f.x > r.width) f.x = 0;
        g.fillRect(f.x, f.y, f.s, f.s);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    c.sound.breath(1.8);
    await c.sleep(2200);
    if (!c.alive()) return;
    ghost.animate([{ opacity: 0 }, { opacity: 0.22 }, { opacity: 0.22 }, { opacity: 0 }], { duration: 3000, easing: "ease-in-out" });
    c.sound.breath(2.2);
    await c.sleep(3200);
    if (!c.alive()) return;
    snow.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 1200, fill: "forwards" });
    await c.sleep(1200);
    cancelAnimationFrame(raf);
    snow.remove(); ghost.remove();
    c.screen.classList.remove("sig-frost");
  },

  // 합승귀: 딩 소리, 층수가 4F까지 올라가 멈추고, 거울에 비친 화면 속에 한 명이 더 서 있다
  "new:合乘鬼": async (c) => {
    const floor = document.createElement("span");
    floor.className = "sig-floor";
    c.status.prepend(floor);
    c.cleanup(() => floor.remove());
    c.sound.ding();
    for (const f of ["1F", "2F", "3F", "4F"]) {
      floor.textContent = `▲ ${f}`;
      c.sound.beep(660, 0.03);
      await c.sleep(750);
      if (!c.alive()) return;
    }
    floor.classList.add("alert");
    floor.textContent = "■ 4F";
    c.sound.ding();
    await c.sleep(900);
    if (!c.alive()) return;

    // 거울: 지금 보이는 화면을 좌우로 뒤집어 비추고, 그 안에 사람 형체를 하나 더 세운다
    const mirror = document.createElement("div");
    mirror.className = "sig-mirror";
    const clone = c.out.cloneNode(true);
    clone.removeAttribute("id");
    clone.scrollTop = 0;
    mirror.appendChild(clone);
    const person = document.createElement("div");
    person.className = "sig-person";
    person.textContent = "人";
    mirror.appendChild(person);
    c.screen.appendChild(mirror);
    c.cleanup(() => mirror.remove());
    requestAnimationFrame(() => { clone.scrollTop = c.out.scrollTop; });
    mirror.animate([{ opacity: 0 }, { opacity: 0.5 }, { opacity: 0.12 }, { opacity: 0.5 }, { opacity: 0 }], { duration: 2600, easing: "steps(8)" });
    c.sound.thump();
    await c.sleep(2600);
    mirror.remove();
    await c.sleep(600);
    floor.remove();
  },

  // 일식귀: 줄마다 숫자 '1'이 붙었다가 하나씩 먹혀 사라지고 "읽었습니다."가 떴다 사라진다
  "new:一食鬼": async (c) => {
    const lines = [...c.out.querySelectorAll(".newform .ln, .verdict .ln")].filter((l) => l.textContent.trim()).slice(-14);
    const ones = [];
    for (const l of lines) {
      const o = document.createElement("span");
      o.className = "sig-one";
      o.textContent = "1";
      l.appendChild(o);
      ones.push(o);
      c.sound.beep(1500, 0.015);
      await c.sleep(90);
    }
    c.cleanup(() => ones.forEach((o) => o.remove()));
    await c.sleep(900);
    for (const o of ones.reverse()) {
      if (!c.alive()) return;
      o.classList.add("eaten");
      c.sound.crunch();
      await c.sleep(260);
      o.remove();
    }
    if (!c.alive()) return;
    const read = c.term.line("sig-read");
    read.textContent = "읽었습니다.";
    c.cleanup(() => read.remove());
    c.sound.thump();
    await c.sleep(1800);
    read.classList.add("vanish");
    await c.sleep(900);
    read.remove();
  }
};

export function hasSignature(key) { return key in SIGS; }
export async function runSignature(key, c) {
  const fn = SIGS[key];
  if (fn) await fn(c);
}
