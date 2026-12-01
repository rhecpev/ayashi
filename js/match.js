// 전승 대조와 엔료 판정 (AI 없이 로컬 규칙으로 처리)
// - 전승 본문은 JSON 원문만 쓴다.
// - 대조: 키워드 점수로 후보를 고르고, 점수가 낮으면 "해당 없음".
// - 판정: enryo_note의 "→ ○괴 후보"를 읽는다.
// - 시연 4건은 data/cases.json의 고정 결과를 쓰므로 여기를 거치지 않는다.

export const VERDICTS = { "僞怪": "위괴", "誤怪": "오괴", "假怪": "가괴", "眞怪": "진괴" };
const KO_TO_HANJA = { "위괴": "僞怪", "오괴": "誤怪", "가괴": "假怪", "진괴": "眞怪" };

export const norm = (s) => String(s).toLowerCase().replace(/[\s.,!?~'"“”‘’…·\-]/g, "");

/** 키워드·이름 점수로 가장 가까운 전승을 고른다. 키워드 2개 이상 또는 이름 일치일 때만 인정 */
export function matchLegend(query, legends) {
  const q = norm(query);
  let best = null, bestScore = 0;
  for (const l of legends) {
    let s = 0;
    for (const k of l.keywords) if (q.includes(norm(k))) s += 1;
    for (const nm of [l.name_ko, l.name_ja, l.reading]) if (nm && q.includes(norm(nm))) s += 3;
    if (s > bestScore) { best = l; bestScore = s; }
  }
  return bestScore >= 2 ? best : null;
}

/** 엔료 판정: { verdict: 僞怪|誤怪|假怪|眞怪, reason: [..] } */
export function judge(legend) {
  const note = legend.enryo_note || "";
  const m = note.match(/(위괴|오괴|가괴|진괴|僞怪|誤怪|假怪|眞怪)/);
  const v = m ? (KO_TO_HANJA[m[1]] || m[1]) : "誤怪";
  const body = note.split("→")[0].trim();
  return { verdict: v, reason: body.split(/(?<=\.)\s+/).filter(Boolean) };
}
