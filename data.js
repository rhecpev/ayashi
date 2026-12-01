// ============================================================
//  발표용 검색 데모 — 데이터 설정 파일
//  이 파일만 수정하면 검색어와 결과를 바꿀 수 있습니다.
// ============================================================
window.SEARCH_CONFIG = {
  // 상단 로고 / 탭 제목
  siteName: "Searchly",

  // 검색 시 "검색 중..." 연출 시간 (ms). 0이면 즉시 표시
  delayMs: 500,

  // 홈 화면 검색창 아래 추천 검색어
  suggestions: ["인공지능", "날씨", "맛집 추천"],

  // 일치하는 키워드가 없을 때 보여줄 문구
  noResultMessage: "검색 결과가 없습니다. 다른 검색어를 입력해 보세요.",

  // keywords: 이 중 하나와 일치(대소문자·공백 무시)하거나 부분 일치하면 results를 표시
  entries: [
    {
      keywords: ["인공지능", "AI", "에이아이", "artificial intelligence"],
      results: [
        {
          title: "인공지능(AI)이란? — 개념과 역사 정리",
          url: "https://example.com/ai/intro",
          description: "인공지능은 인간의 학습·추론·지각 능력을 컴퓨터로 구현하는 기술입니다. 1956년 다트머스 회의부터 최신 생성형 AI까지 흐름을 정리했습니다."
        },
        {
          title: "2026년 생성형 AI 트렌드 TOP 10",
          url: "https://example.com/ai/trends-2026",
          description: "에이전트, 멀티모달, 온디바이스 AI 등 올해 주목받는 생성형 AI 트렌드를 한눈에 살펴봅니다."
        },
        {
          title: "AI 입문자를 위한 학습 로드맵",
          url: "https://example.com/ai/roadmap",
          description: "수학 기초부터 머신러닝, 딥러닝 프레임워크까지 단계별로 무엇을 공부하면 좋을지 안내합니다."
        }
      ]
    },
    {
      keywords: ["날씨", "오늘 날씨", "weather"],
      results: [
        {
          title: "오늘의 날씨 — 서울 맑음, 최고 12°C",
          url: "https://example.com/weather/today",
          description: "전국 대체로 맑고 일교차가 크겠습니다. 아침 최저 2°C, 낮 최고 12°C. 미세먼지 '보통'."
        },
        {
          title: "주간 날씨 예보",
          url: "https://example.com/weather/week",
          description: "이번 주 후반 찬 공기가 내려오며 기온이 떨어지겠습니다. 주말에는 중부지방에 눈 소식이 있습니다."
        }
      ]
    },
    {
      keywords: ["맛집", "맛집 추천", "restaurant"],
      results: [
        {
          title: "현지인이 추천하는 동네 맛집 20선",
          url: "https://example.com/food/local-20",
          description: "웨이팅 없이 즐길 수 있는 숨은 맛집들을 지역별로 모았습니다."
        },
        {
          title: "혼밥하기 좋은 식당 리스트",
          url: "https://example.com/food/solo",
          description: "1인석이 잘 갖춰진, 혼자서도 편하게 식사할 수 있는 식당을 소개합니다."
        }
      ]
    }
  ]
};
