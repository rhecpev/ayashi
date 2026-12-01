// AI 처리 계층 (명세 5장)
// - AI는 전승 본문을 쓰지 않는다. 대조(ID 선택)·신종 등록·엔료 판정만 맡는다.
// - endpoint가 null이면 오프라인 모드: 키워드 점수로 대조하고, 판정은 enryo_note에서 읽는다.
//   신종 등록은 AI가 있어야 하므로 오프라인에서는 null을 돌려준다.
// - 시연 4건은 data/cases.json의 고정 결과를 쓰므로 이 계층을 거치지 않는다.

export const config = {
  endpoint: null // 예: "/api/ai"  (server.js에 AI 프록시를 붙인 뒤 지정)
};

export const VERDICTS = { "僞怪": "위괴", "誤怪": "오괴", "假怪": "가괴", "眞怪": "진괴" };
const KO_TO_HANJA = { "위괴": "僞怪", "오괴": "誤怪", "가괴": "假怪", "진괴": "眞怪" };

export const norm = (s) => String(s).toLowerCase().replace(/[\s.,!?~'"“”‘’…·\-]/g, "");

/** 키워드로 후보 5~10건을 미리 좁힌다 */
export function prefilter(query, legends, n = 10) {
  const q = norm(query);
  return legends
    .map((l) => {
      let s = 0;
      for (const k of l.keywords) if (q.includes(norm(k))) s += 1;
      for (const nm of [l.name_ko, l.name_ja, l.reading]) if (nm && q.includes(norm(nm))) s += 3;
      return { l, s };
    })
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .slice(0, n);
}

async function callAI(task, payload, validate) {
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(config.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task, ...payload })
      });
      const data = await res.json();
      if (validate(data)) return data;
    } catch (e) { /* 재요청 */ }
  }
  return null;
}

/** 전승 대조: 후보 중 ID 하나 또는 null. JSON에 없는 ID는 무조건 null. */
export async function matchLegend(query, candidates, legends) {
  if (!candidates.length) return null;
  const ids = new Set(legends.map((l) => l.id));
  if (config.endpoint) {
    const r = await callAI("match", {
      query,
      candidates: candidates.map(({ l }) => ({ id: l.id, name: l.name_ko, keywords: l.keywords, summary: l.summary }))
    }, (d) => d && "match_id" in d);
    if (!r) return null; // 형식 오류 2회 → 신종 등록으로
    return r.match_id && ids.has(r.match_id) ? r.match_id : null;
  }
  // 오프라인: 키워드 2개 이상 또는 이름 일치
  return candidates[0].s >= 2 ? candidates[0].l.id : null;
}

/** 엔료 판정: { verdict: 僞怪|誤怪|假怪|眞怪, reason: [..] } */
export async function judge(subject, query) {
  if (config.endpoint) {
    const r = await callAI("judge", { query, subject }, (d) => d && d.verdict in VERDICTS && Array.isArray(d.reason));
    if (r) return { verdict: r.verdict, reason: r.reason.slice(0, 3) };
  }
  // 오프라인: enryo_note의 "→ ○괴 후보"를 읽는다
  const note = subject.enryo_note || "";
  const m = note.match(/(위괴|오괴|가괴|진괴|僞怪|誤怪|假怪|眞怪)/);
  const v = m ? (KO_TO_HANJA[m[1]] || m[1]) : "誤怪";
  const body = note.split("→")[0].trim();
  return { verdict: v, reason: body.split(/(?<=\.)\s+/).filter(Boolean) };
}

/** 신종 등록: AI가 없으면 null */
export async function createNew(query) {
  if (!config.endpoint) return null;
  return callAI("create", { query }, (d) => d && d.name_ko && d.name_ja && d.description && Array.isArray(d.conditions));
}
