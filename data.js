// ============================================================
//  백귀야행 요괴 검색 — 데이터 설정 파일
//  이 파일만 수정하면 검색어와 결과를 바꿀 수 있습니다.
// ============================================================
window.SEARCH_CONFIG = {
  siteName: "百鬼검색",
  tagline: "도리야마 세키엔 『화도백귀야행』(1776) 수록 요괴 48종",
  delayMs: 600,
  suggestions: ["갓파", "누라리횬", "불", "여자", "산", "고양이"],
  noResultMessage: "에 해당하는 요괴를 찾지 못했습니다. 이름이나 '불', '물', '산' 같은 특징으로 검색해 보세요.",

  // 이 단어로 검색하면 48종 전체를 보여줍니다
  allKeywords: ["백귀야행", "화도백귀야행", "세키엔", "도리야마", "전체", "요괴", "百鬼夜行"],

  // 발표용 커스텀 검색어: 여기 keywords가 일치하면 아래 ids의 요괴만 이 순서대로 보여줍니다 (요괴 검색보다 우선)
  custom: [
    { keywords: ["무서운", "무서운요괴"], title: "발표자 추천 · 가장 무서운 요괴", ids: ["kasha", "kurozuka", "ushioni", "yamambo"] }
  ],

  // detail 링크: https://yokai.jp/ko/yokai/{id}
  detailBase: "https://yokai.jp/ko/yokai/",

  yokai: [
    { id: "kodama", name: "코다마", jp: "木魅", reading: "こだま", aliases: ["kodama", "나무정령"], tags: ["산", "나무", "정령"], desc: "수백 년 묵은 노목에 깃든다는 나무의 정령. 그런 나무를 함부로 베면 재앙이 내린다고 여겨졌다." },
    { id: "tengu", name: "덴구", jp: "天狗", reading: "てんぐ", aliases: ["tengu", "텐구"], tags: ["산", "새", "신"], desc: "깊은 산에 사는 괴이이자 신. 코가 긴 하나타카 덴구와 까마귀 부리를 한 가라스 덴구로 나뉜다." },
    { id: "yamabiko", name: "야마비코", jp: "幽谷響", reading: "やまびこ", aliases: ["yamabiko", "산울림", "메아리"], tags: ["산", "소리"], desc: "산에서 되돌아오는 메아리를 산의 정령이 대답하는 소리로 여긴 데서 나온 요괴." },
    { id: "yamambo", name: "야만바", jp: "山姥", reading: "やまうば", aliases: ["yamanba", "야마우바", "산할멈"], tags: ["산", "여자", "노파"], desc: "깊은 산에 사는 노파 요괴. 사람을 잡아먹는 무서운 존재이면서 금태랑(긴타로)을 기른 어머니로도 전해진다." },
    { id: "yamarow", name: "야마와로", jp: "山童", reading: "やまわろ", aliases: ["yamawaro"], tags: ["산", "아이"], desc: "서일본 산지에 나타나는 아이 모습의 요괴. 겨울이면 강에서 산으로 올라온 갓파라는 설도 있다." },
    { id: "inugami", name: "이누가미", jp: "犬神", reading: "いぬがみ", aliases: ["inugami"], tags: ["동물", "개", "빙의"], desc: "시코쿠 등지에서 특정 집안에 대대로 붙어 다닌다는 개의 영. 사람에게 씌어 병을 일으킨다." },
    { id: "nekomata", name: "네코마타", jp: "猫また", reading: "ねこまた", aliases: ["nekomata", "고양이요괴"], tags: ["동물", "고양이", "둔갑"], desc: "오래 산 고양이의 꼬리가 둘로 갈라지며 변한 요괴. 사람으로 둔갑하거나 춤을 춘다고 한다." },
    { id: "kappa", name: "갓파", jp: "河童", reading: "かっぱ", aliases: ["kappa", "캇파", "카파"], tags: ["물", "강"], desc: "강과 연못에 사는 물의 요괴. 머리 위 접시에 물이 마르면 힘을 잃고, 오이와 씨름을 좋아한다." },
    { id: "kawauso", name: "가와우소", jp: "獺", reading: "かわうそ", aliases: ["kawauso", "카와우소", "수달"], tags: ["물", "강", "동물", "둔갑"], desc: "나이 든 수달이 사람으로 둔갑해 홀린다는 요괴. 아이나 아름다운 여인의 모습으로 나타난다." },
    { id: "akaname", name: "아카나메", jp: "垢嘗", reading: "あかなめ", aliases: ["akaname", "때핥기"], tags: ["집", "목욕탕"], desc: "밤중에 낡은 목욕탕에 들어와 쌓인 때를 핥는 요괴. 깨끗이 청소하라는 교훈으로 이어졌다." },
    { id: "tanuki", name: "다누키", jp: "狸", reading: "たぬき", aliases: ["tanuki", "타누키", "너구리"], tags: ["동물", "너구리", "둔갑"], desc: "사람을 홀리고 둔갑하는 너구리. 여우와 함께 일본 둔갑 동물의 대표 격이다." },
    { id: "kamaitachi", name: "가마이타치", jp: "窮奇", reading: "かまいたち", aliases: ["kamaitachi", "카마이타치", "낫족제비"], tags: ["바람", "동물"], desc: "회오리바람을 타고 와 사람의 살갗을 베고 가는 요괴. 피는 나지 않고 아프지도 않다고 한다." },
    { id: "amikiri", name: "아미키리", jp: "網剪", reading: "あみきり", aliases: ["amikiri", "그물자르기"], tags: ["집", "벌레"], desc: "가재 같은 집게를 지닌 요괴. 그림만 남고 전승은 거의 없어, 모기장이나 그물을 자른다는 해석이 붙었다." },
    { id: "jorogumo", name: "조로구모", jp: "絡新婦", reading: "じょろうぐも", aliases: ["jorogumo", "거미여인"], tags: ["여자", "거미", "둔갑"], desc: "아름다운 여인으로 둔갑해 남자를 홀리는 거미 요괴. 폭포 속에 산다는 전승도 있다." },
    { id: "sogenbi", name: "소겐비", jp: "叢原火", reading: "そうげんび", aliases: ["sogenbi"], tags: ["불", "승려", "원한"], desc: "교토 미부데라의 기름을 훔친 승려가 죄를 받아 불덩이가 되었다는 괴화." },
    { id: "tsurube-bi", name: "쓰루베비", jp: "釣瓶火", reading: "つるべび", aliases: ["tsurubebi", "두레박불", "들깨불"], tags: ["불", "나무"], desc: "나뭇가지에서 두레박처럼 오르내리며 흔들리는 푸른 불. 불꽃 속에 얼굴이 보이기도 한다." },
    { id: "furari-bi", name: "후라리비", jp: "ふらり火", reading: "ふらりび", aliases: ["furaribi", "후라리불"], tags: ["불", "새"], desc: "불길에 휩싸인 새 모양으로 떠다니는 괴화. 공양받지 못한 영혼이라는 설이 있다." },
    { id: "ubagabi", name: "우바가비", jp: "姥ヶ火", reading: "うばがび", aliases: ["ubagabi", "노파불"], tags: ["불", "노파", "여자"], desc: "기름을 훔친 노파의 영혼이 불덩이가 되었다는 괴화. 불 속에 노파의 얼굴이 떠오른다." },
    { id: "kasha", name: "가샤", jp: "火車", reading: "かしゃ", aliases: ["kasha", "화차", "카샤"], tags: ["불", "고양이", "죽음"], desc: "악행을 쌓은 사람의 장례 행렬에 나타나 시신을 빼앗아 가는 요괴. 고양이가 변한 것이라고도 한다." },
    { id: "yanari", name: "야나리", jp: "鳴屋", reading: "やなり", aliases: ["yanari", "집울림"], tags: ["집", "소리"], desc: "까닭 없이 집이 삐걱거리며 흔들리는 현상. 작은 오니들이 집을 흔들어서라고 여겼다." },
    { id: "ubume", name: "우부메", jp: "産女", reading: "うぶめ", aliases: ["ubume"], tags: ["여자", "유령", "아이", "물"], desc: "출산 중 죽은 여인의 망령. 지나가는 사람에게 아기를 안아 달라고 부탁한다." },
    { id: "umi-zatou", name: "우미자토", jp: "海座頭", reading: "うみざとう", aliases: ["umizato", "바다맹인"], tags: ["바다", "물"], desc: "비파를 멘 맹인 승려 모습으로 바다 위를 걷는 요괴. 그믐밤 배 앞에 나타난다." },
    { id: "nodera-bo", name: "노데라보", jp: "野寺坊", reading: "のでらぼう", aliases: ["noderabo"], tags: ["승려", "절"], desc: "황폐한 절에서 해질녘 홀로 종을 치는 승려 모습의 요괴." },
    { id: "taka-onna", name: "다카온나", jp: "高女", reading: "たかおんな", aliases: ["takaonna", "키큰여자"], tags: ["여자", "집"], desc: "하반신을 길게 늘여 2층 창문을 엿보는 여인 요괴." },
    { id: "te-no-me", name: "데노메", jp: "手の目", reading: "てのめ", aliases: ["tenome", "손눈"], tags: ["눈", "밤"], desc: "두 손바닥에 눈이 달린 맹인 모습의 요괴. 밤길에 더듬거리며 나타난다." },
    { id: "tesso", name: "뎃소", jp: "鉄鼠", reading: "てっそ", aliases: ["tesso", "텟소", "쇠쥐"], tags: ["동물", "쥐", "승려", "원한"], desc: "원한을 품고 죽은 승려 라이고의 원념이 수많은 쥐가 되어 경전을 갉아먹었다는 요괴." },
    { id: "kurozuka", name: "구로즈카", jp: "黒塚", reading: "くろづか", aliases: ["kurozuka", "오니바바", "아다치가하라"], tags: ["여자", "노파", "오니"], desc: "아다치가하라의 외딴집에서 나그네를 잡아먹었다는 오니 노파의 전설." },
    { id: "rokurokubi", name: "로쿠로쿠비", jp: "飛頭蛮", reading: "ろくろくび", aliases: ["rokurokubi", "목긴요괴"], tags: ["여자", "밤", "목"], desc: "밤이 되면 목이 길게 늘어나거나 머리만 빠져나가 날아다니는 요괴." },
    { id: "sakabashira", name: "사카바시라", jp: "逆柱", reading: "さかばしら", aliases: ["sakabashira", "역기둥"], tags: ["집", "소리"], desc: "나무를 거꾸로 세워 쓴 기둥이 밤마다 신음하며 집안에 재앙을 부른다는 괴이." },
    { id: "makura-gaeshi", name: "마쿠라가에시", jp: "反枕", reading: "まくらがえし", aliases: ["makuragaeshi", "베개뒤집기"], tags: ["집", "밤", "잠"], desc: "자는 사이 베개를 뒤집거나 머리와 발의 방향을 바꿔 놓는 요괴." },
    { id: "yuki-onna", name: "유키온나", jp: "雪女", reading: "ゆきおんな", aliases: ["yukionna", "눈여자", "설녀"], tags: ["여자", "눈", "겨울", "산"], desc: "눈 내리는 밤에 나타나는 하얀 여인. 입김으로 사람을 얼려 죽인다고 한다." },
    { id: "ikiryo", name: "이키료", jp: "生霊", reading: "いきりょう", aliases: ["ikiryo", "생령"], tags: ["유령", "원한", "여자"], desc: "살아 있는 사람의 강한 원한이나 집착이 몸을 떠나 상대에게 씌는 혼." },
    { id: "yurei", name: "유레이", jp: "幽霊", reading: "ゆうれい", aliases: ["yurei", "유령"], tags: ["유령", "죽음", "여자"], desc: "이승에 미련을 남긴 죽은 자의 혼. 세키엔의 그림은 발 없는 유령 도상을 굳혔다." },
    { id: "mikoshi-nyudo", name: "미코시뉴도", jp: "見越", reading: "みこしにゅうどう", aliases: ["mikoshinyudo", "미코시"], tags: ["승려", "밤"], desc: "올려다볼수록 점점 커지는 승려 모습의 요괴. '꿰뚫어 봤다'고 외치면 사라진다." },
    { id: "shoukera", name: "쇼케라", jp: "しょうけら", reading: "しょうけら", aliases: ["shokera", "쇼우케라"], tags: ["집", "밤", "신앙"], desc: "경신일 밤 잠든 사람을 천창으로 엿본다는 요괴. 경신 신앙과 관련 있다." },
    { id: "hyosube", name: "효스베", jp: "ひょうすべ", reading: "ひょうすべ", aliases: ["hyosube"], tags: ["물", "강"], desc: "규슈 강가에 사는 털투성이 요괴. 갓파의 한 종류로 여겨진다." },
    { id: "waira", name: "와이라", jp: "わいら", reading: "わいら", aliases: ["waira"], tags: ["산", "동물"], desc: "소처럼 큰 몸에 갈고리 발톱을 지닌 요괴. 그림만 전해져 정체가 수수께끼다." },
    { id: "otoroshi", name: "오토로시", jp: "おとろし", reading: "おとろし", aliases: ["otoroshi"], tags: ["절", "신앙"], desc: "긴 앞머리로 얼굴을 덮은 요괴. 신사 도리이 위에서 불경한 자를 덮친다는 해석이 있다." },
    { id: "nuribotoke", name: "누리보토케", jp: "ぬりぼとけ", reading: "ぬりぼとけ", aliases: ["nuribotoke", "칠불"], tags: ["승려", "절", "불단"], desc: "불단에서 튀어나오는 시커먼 몸에 눈알이 늘어진 요괴." },
    { id: "nure-onna", name: "누레온나", jp: "濡女", reading: "ぬれおんな", aliases: ["nureonna", "젖은여자"], tags: ["여자", "물", "바다", "뱀"], desc: "여인의 얼굴에 뱀의 몸을 한 물가의 요괴. 젖은 머리칼로 나타난다." },
    { id: "nurarihyon", name: "누라리횬", jp: "ぬらりひょん", reading: "ぬらりひょん", aliases: ["nurarihyon", "요괴총대장"], tags: ["노인", "집"], desc: "뒤통수가 크게 부푼 노인 요괴. 바쁜 저녁 남의 집에 스스럼없이 들어와 차를 마신다. 후대에 요괴 총대장으로 불렸다." },
    { id: "gangoji-no-oni", name: "간고지의 오니", jp: "元興寺", reading: "がごぜ", aliases: ["gangoji", "간고지", "가고제"], tags: ["오니", "절"], desc: "나라 간고지 종루에 나타났다는 오니. 힘센 동자승에게 퇴치되었다는 이야기가 전한다." },
    { id: "ouni", name: "오우니", jp: "苧うに", reading: "おうに", aliases: ["ouni"], tags: ["산", "오니", "여자"], desc: "온몸이 삼실 같은 털로 덮이고 입이 귀까지 찢어진 산속의 요괴." },
    { id: "ao-bozu", name: "아오보즈", jp: "青坊主", reading: "あおぼうず", aliases: ["aobozu", "청보우즈", "파란중"], tags: ["승려", "집"], desc: "빈집에 나타나는 푸른 몸의 외눈 승려 요괴." },
    { id: "akashita", name: "아카시타", jp: "赤舌", reading: "あかした", aliases: ["akashita", "붉은혀"], tags: ["물", "구름"], desc: "검은 구름 속에서 큰 입과 붉은 혀를 드러낸 요괴. 논의 수문을 지킨다는 해석이 있다." },
    { id: "nuppefuhofu", name: "눗페후호후", jp: "ぬっぺふほふ", reading: "ぬっぺふほふ", aliases: ["nuppefuhofu", "눗페라보", "고깃덩이"], tags: ["절", "밤"], desc: "주름진 고깃덩이에 얼굴이 붙은 듯한 요괴. 폐사에 나타나며 썩은 냄새가 난다." },
    { id: "ushioni", name: "우시오니", jp: "牛鬼", reading: "うしおに", aliases: ["ushioni", "규키", "소귀신"], tags: ["바다", "물", "소", "오니"], desc: "소의 머리에 거미나 오니의 몸을 한 바닷가의 흉포한 요괴. 사람을 습격해 잡아먹는다." },
    { id: "uwan", name: "우완", jp: "うわん", reading: "うわん", aliases: ["uwan"], tags: ["집", "소리", "절"], desc: "폐가나 낡은 절의 담장에서 '우완!' 하고 소리쳐 사람을 놀라게 하는 요괴." }
  ]
};
