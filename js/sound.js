// Web Audio로 합성하는 효과음 (외부 음원 파일 없음)
let ctx = null;
let master = null;

export function unlock() {
  try {
    if (!ctx) {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
    }
    if (ctx.state === "suspended") ctx.resume();
  } catch (e) { ctx = null; }
}

const sleep = (s) => new Promise((r) => setTimeout(r, s * 1000));

function tone(freq, t0, dur, vol = 0.06, type = "sine") {
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, t0);
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.005);
  g.gain.setValueAtTime(vol, t0 + dur - 0.01);
  g.gain.linearRampToValueAtTime(0, t0 + dur);
  o.connect(g).connect(master);
  o.start(t0);
  o.stop(t0 + dur + 0.02);
  return o;
}

let noiseBuf = null;
function getNoise() {
  if (!noiseBuf) {
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  return noiseBuf;
}
function noise(t0, dur, vol = 0.05, freq = 0, q = 1) {
  const s = ctx.createBufferSource();
  s.buffer = getNoise();
  s.loop = true;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(vol, t0 + 0.005);
  g.gain.setValueAtTime(vol, t0 + dur - 0.01);
  g.gain.linearRampToValueAtTime(0, t0 + dur);
  let node = s;
  if (freq) {
    const f = ctx.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = freq;
    f.Q.value = q;
    node.connect(f);
    node = f;
  }
  node.connect(g).connect(master);
  s.start(t0);
  s.stop(t0 + dur + 0.02);
}

const DTMF = {
  "1": [697, 1209], "2": [697, 1336], "3": [697, 1477], "4": [770, 1209], "5": [770, 1336],
  "6": [770, 1477], "7": [852, 1209], "8": [852, 1336], "9": [852, 1477], "0": [941, 1336]
};

/** 다이얼 + 모뎀 핸드셰이크. 약 5.5초 */
export async function modemConnect(number = "01846") {
  if (!ctx) return sleep(1.5);
  let t = ctx.currentTime + 0.05;
  // 발신음
  tone(350, t, 0.7, 0.04); tone(440, t, 0.7, 0.04); t += 0.8;
  // 다이얼
  for (const d of number) {
    const [a, b] = DTMF[d] || DTMF["0"];
    tone(a, t, 0.09, 0.05); tone(b, t, 0.09, 0.05); t += 0.14;
  }
  t += 0.4;
  // 응답 톤
  tone(2100, t, 1.0, 0.035); t += 1.05;
  // 협상음
  tone(1200, t, 0.25, 0.03, "square"); tone(2400, t + 0.25, 0.25, 0.025, "square");
  noise(t + 0.1, 0.4, 0.03, 1800, 2); t += 0.55;
  for (let i = 0; i < 6; i++) {
    const o = tone(980 + i * 160, t, 0.12, 0.025, "sawtooth");
    o.frequency.linearRampToValueAtTime(1650 + i * 90, t + 0.12);
    t += 0.13;
  }
  noise(t, 1.3, 0.045, 2200, 0.6); tone(1650, t, 0.6, 0.015, "square"); t += 1.35;
  await sleep(t - ctx.currentTime);
}

/** 모뎀 끊김음 */
export async function hangup() {
  if (!ctx) return sleep(0.8);
  const t = ctx.currentTime + 0.02;
  noise(t, 0.05, 0.08);
  noise(t + 0.08, 0.35, 0.05, 2400, 1);
  tone(480, t + 0.5, 0.25, 0.04); tone(620, t + 0.5, 0.25, 0.04);
  tone(480, t + 1.0, 0.25, 0.04); tone(620, t + 1.0, 0.25, 0.04);
  await sleep(1.35);
}

/** 도트 프린터 */
export function printer(sec = 3.5) {
  if (!ctx) return;
  let t = ctx.currentTime + 0.05;
  const end = t + sec;
  let col = 0;
  while (t < end) {
    noise(t, 0.018, 0.06, 3000 + Math.random() * 1500, 4);
    t += 0.028 + Math.random() * 0.006;
    if (++col % 36 === 0) {
      noise(t, 0.22, 0.03, 600, 1);   // 캐리지 복귀
      tone(90, t, 0.18, 0.03, "square"); // 종이 이송
      t += 0.26;
    }
  }
}

export function beep(freq = 880, dur = 0.1) {
  if (!ctx) return;
  tone(freq, ctx.currentTime + 0.01, dur, 0.04, "square");
}

export function key() {
  if (!ctx) return;
  noise(ctx.currentTime + 0.001, 0.012, 0.02, 2500, 3);
}

/** 판정문 타자 소리 (타닥) */
export function tak() {
  if (!ctx) return;
  const t = ctx.currentTime + 0.001;
  noise(t, 0.016, 0.11, 1600 + Math.random() * 1600, 2.5);
  tone(120 + Math.random() * 70, t, 0.022, 0.05, "square");
}

/** 그림파일 수신음 (지지직). 멈추는 함수를 돌려준다 */
export function scan() {
  if (!ctx) return () => {};
  const t = ctx.currentTime + 0.02;
  const s = ctx.createBufferSource();
  s.buffer = getNoise(); s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.frequency.value = 2400; f.Q.value = 2.5;
  const g = ctx.createGain(); g.gain.value = 0.03;
  const lfo = ctx.createOscillator(); lfo.type = "square"; lfo.frequency.value = 19;
  const lg = ctx.createGain(); lg.gain.value = 0.025;
  lfo.connect(lg).connect(g.gain);
  const o = ctx.createOscillator(); o.type = "square";
  const og = ctx.createGain(); og.gain.value = 0.01;
  for (let i = 0; i < 400; i++) o.frequency.setValueAtTime(900 + Math.random() * 1600, t + i * 0.045);
  s.connect(f).connect(g).connect(master);
  o.connect(og).connect(master);
  s.start(t); lfo.start(t); o.start(t);
  return () => {
    const n = ctx.currentTime;
    g.gain.cancelScheduledValues(n); g.gain.setValueAtTime(0, n);
    og.gain.setValueAtTime(0, n);
    [s, lfo, o].forEach((x) => { try { x.stop(n + 0.05); } catch (e) {} });
  };
}

/** 날갯짓 바람 소리 */
export function whoosh(dur = 0.9) {
  if (!ctx) return;
  const t = ctx.currentTime + 0.01;
  const s = ctx.createBufferSource(); s.buffer = getNoise(); s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.2;
  f.frequency.setValueAtTime(250, t);
  f.frequency.exponentialRampToValueAtTime(1400, t + dur * 0.5);
  f.frequency.exponentialRampToValueAtTime(220, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.22, t + dur * 0.45);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master);
  s.start(t); s.stop(t + dur + 0.05);
}

/** 차가운 숨소리 */
export function breath(dur = 1.6) {
  if (!ctx) return;
  const t = ctx.currentTime + 0.01;
  const s = ctx.createBufferSource(); s.buffer = getNoise(); s.loop = true;
  const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 900;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.12, t + dur * 0.35);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f).connect(g).connect(master);
  s.start(t); s.stop(t + dur + 0.05);
}

/** 엘리베이터 도착음 (딩-동) */
export function ding() {
  if (!ctx) return;
  const t = ctx.currentTime + 0.01;
  [[1318, 0], [988, 0.45]].forEach(([f, d]) => {
    const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t + d);
    g.gain.exponentialRampToValueAtTime(0.12, t + d + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + d + 1.2);
    o.connect(g).connect(master); o.start(t + d); o.stop(t + d + 1.3);
  });
}

/** 갉아먹는 소리 */
export function crunch() {
  if (!ctx) return;
  const t = ctx.currentTime + 0.01;
  for (let i = 0; i < 3; i++) noise(t + i * 0.05 + Math.random() * 0.02, 0.025, 0.09, 700 + Math.random() * 900, 3);
}

/** 늘어나는 소리 (삐걱이며 올라가는 저음) */
export function stretch(dur = 2.4) {
  if (!ctx) return;
  const t = ctx.currentTime + 0.01;
  const o = ctx.createOscillator(); o.type = "sawtooth";
  o.frequency.setValueAtTime(55, t);
  o.frequency.exponentialRampToValueAtTime(220, t + dur);
  const f = ctx.createBiquadFilter(); f.type = "lowpass"; f.frequency.value = 700;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.06, t + 0.3);
  g.gain.setValueAtTime(0.06, t + dur - 0.2);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f).connect(g).connect(master);
  o.start(t); o.stop(t + dur + 0.05);
}

/** 낮게 쿵 울리는 소리 */
export function thump() {
  if (!ctx) return;
  const t = ctx.currentTime + 0.01;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = "sine";
  o.frequency.setValueAtTime(90, t);
  o.frequency.exponentialRampToValueAtTime(38, t + 0.35);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.35, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.5);
}

/** 진괴: 깔리는 저음. 멈추는 함수를 돌려준다 */
export function drone() {
  if (!ctx) return () => {};
  const t = ctx.currentTime + 0.05;
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.07, t + 4);
  g.connect(master);
  const oscs = [43, 45.5, 86.3].map((f, i) => {
    const o = ctx.createOscillator();
    o.type = i === 2 ? "triangle" : "sawtooth";
    o.frequency.value = f;
    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass"; lp.frequency.value = 220;
    o.connect(lp).connect(g);
    o.start(t);
    return o;
  });
  return () => {
    const n = ctx.currentTime;
    g.gain.cancelScheduledValues(n);
    g.gain.setValueAtTime(g.gain.value, n);
    g.gain.linearRampToValueAtTime(0, n + 0.15);
    oscs.forEach((o) => o.stop(n + 0.2));
  };
}

/** 진괴: 깨지는 소리 */
export function glitch(sec = 1.2) {
  if (!ctx) return;
  let t = ctx.currentTime + 0.02;
  const end = t + sec;
  while (t < end) {
    const d = 0.02 + Math.random() * 0.07;
    if (Math.random() < 0.5) tone(80 + Math.random() * 1800, t, d, 0.03, "square");
    else noise(t, d, 0.04, 200 + Math.random() * 4000, 2);
    t += d + Math.random() * 0.04;
  }
}
