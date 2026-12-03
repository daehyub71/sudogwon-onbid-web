// 화면용 자료 계약 — sudogwon-onbid SPEC §6(피드) · §9.1(W1~W8), PLAN §3.1.
// 이 파일은 주 세션이 고정한다. 바꿀 때는 테스트와 함께 바꾼다.

/** 피드 items.json 한 원소 (schema_version 1). 없을 수 있는 열은 optional. */
export interface FeedItem {
  id: string;
  nm: string;
  sd: string;
  sgg: string;
  emd?: string;
  lat: number;
  lng: number;
  geo: "building" | "approx" | "none";
  use: string; // 상가용및업무용건물 · 주거용건물 · 용도복합용건물 · 토지 · 산업용및기타특수용건물
  prpt: string;
  apr?: number;
  min?: number;
  mint?: string; // 최저입찰가가 숫자가 아닐 때 원문(예: "비공개")
  rate?: number; // min ÷ apr
  fail: number;
  stat: string;
  bs?: string; // ISO 8601 +09:00
  be?: string;
  pv: boolean;
  bat?: boolean; // 일괄입찰 — 금액은 묶인 물건 합계 (피드 v2)
  url: string;
  seen: string; // YYYY-MM-DD
}

/** 피드 meta.json */
export interface FeedMeta {
  schema_version: number;
  generated_at: string;
  count: number;
  counts: { sd: Record<string, number>; geo: Record<string, number> };
}

/** 철도 등급 — seoul-rail-progress tierOf: 단계 5·6 → 1(공사 중), 3·4 → 2(확정 계획), 1·2 → 3(구상), 7 → 개통(제외). */
export type Tier = 1 | 2 | 3;

/** 화면용 새 노선 역 (stations.json 의 new). */
export interface Station {
  i: number; // 역 번호(배열 위치)
  name: string; // 표시 이름 — 숫자 · 코드(예: "108", "SB07")면 "<노선> 새 역"
  line: string; // 가장 가까운 구간의 노선 이름
  tier: Tier; // 그 구간의 등급
  lat: number;
  lng: number;
}

/** 화면용 노선 구간 선형 (sections.geojson 과 lines.json 을 section_id 로 잇는다). 개통(7) 구간은 넣지 않는다. */
export interface LineFeature {
  sectionId: string;
  line: string;
  tier: Tier;
  coords: [number, number][][]; // MultiLineString — [lat, lng] 순서(Leaflet)
}

/** 입찰 회차 — 피드 한 줄 (SPEC D18: 피드 한 줄은 회차, 화면 단위는 물건). */
export interface Round {
  id: string; // 피드 id (물건관리번호:공매조건번호)
  min?: number;
  mint?: string;
  rate?: number;
  fail: number;
  stat: string;
  bs?: string;
  be?: string;
  pv: boolean;
  url: string;
}

/** 화면용 물건 — 같은 물건관리번호(피드 id 의 ':' 앞)의 회차를 묶는다. */
export interface Unit {
  uid: string; // 물건관리번호
  nm: string;
  sd: string;
  sgg: string;
  emd?: string;
  lat: number;
  lng: number;
  geo: "building" | "approx" | "none";
  use: string;
  prpt: string;
  apr?: number; // 정렬 뒤 첫 회차의 값
  seen: string; // 회차 중 가장 이른 날
  rounds: Round[]; // be 오름차순, be 없는 것 뒤, 같으면 id 오름차순. 물건 단위 열은 정렬 뒤 첫 회차에서
  st?: number; // 가장 가까운 새 노선 역 번호
  d?: number; // 그 역까지 거리(m, 정수). geo none 이거나 역이 없으면 없음
  bat?: boolean; // 회차 중 하나라도 bat 이면 true
  g: number; // 같은 건물 물건 수(자기 포함, 물건 단위) — geo building 이고 lat·lng 가 같은 것. 그 밖은 1
}

/** 화면에 내는 물건 — 지금 회차를 붙인다. */
export interface UnitView extends Unit {
  cur: Round; // 아직 마감 안 된(be ≥ now) 가장 이른 회차, 없으면 마지막 회차
}

/** public/data/site.json — 빌드 전처리 결과 한 파일 */
export interface SiteData {
  meta: FeedMeta;
  stations: Station[];
  lines: LineFeature[];
  items: Unit[]; // uid 오름차순
}

/** 용도 칩 — 피드 use 값과 1:1 */
export const USE_CHIPS = [
  { key: "land", label: "토지", use: "토지" },
  { key: "home", label: "주거용", use: "주거용건물" },
  { key: "shop", label: "상가 · 업무용", use: "상가용및업무용건물" },
  { key: "mixed", label: "용도복합", use: "용도복합용건물" },
  { key: "etc", label: "산업 · 기타", use: "산업용및기타특수용건물" },
] as const;
export type UseKey = (typeof USE_CHIPS)[number]["key"];

export type SortKey = "deadline" | "price" | "station";

/** 걸러 보기 상태 — 주소창 쿼리와 1:1 (DESIGN §2) */
export interface Filter {
  q: string; // 물건명 · 시군구 · 읍면동 포함 검색(공백 무시하지 않음, 대소문자 무관)
  sd: string | null; // 시도
  sgg: string | null; // 시군구
  uses: UseKey[]; // 비어 있으면 전부
  minPrice: number | null; // 최저입찰가 하한(원)
  maxPrice: number | null; // 상한(원)
  minFail: number | null; // 유찰 횟수 이상
  deadline: "week" | "month" | null; // 입찰 마감이 기준 시각부터 7일 · 30일 안(지난 것 제외)
  km: 0.5 | 1 | 2 | null; // 새 노선 역 거리 안
  pv: boolean; // true 면 수의계약 가능만
  sort: SortKey;
}
