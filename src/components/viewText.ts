// 화면 문구 도우미 — 걸러 보기 요약 · 가격 칸 · 위치 표지. 계산은 lib 에 두고 여기서는 문구만 만든다.
import { USE_CHIPS, type Filter, type Round, type Unit } from "@/lib/types";
import { formatDate, formatRate, formatWon } from "@/lib/format";

/** 최저입찰가 select 의 선택지. min · max 는 원 단위(경계 포함 규칙은 lib 의 applyFilter 와 같다). */
export const PRICE_OPTIONS = [
  { key: "all", label: "전체", min: null, max: null },
  { key: "u1", label: "1억 이하", min: null, max: 100000000 },
  { key: "r15", label: "1억~5억", min: 100000001, max: 500000000 },
  { key: "r510", label: "5억~10억", min: 500000001, max: 1000000000 },
  { key: "o10", label: "10억 넘음", min: 1000000001, max: null },
] as const;

/**
 * 현재 최저입찰가 범위가 어느 선택지인지 찾는다. 주소창에서 온 임의 값이면 "custom".
 * @param minPrice 하한(원)
 * @param maxPrice 상한(원)
 * @returns 선택지 키
 */
export function priceKey(minPrice: number | null, maxPrice: number | null): string {
  const hit = PRICE_OPTIONS.find((o) => o.min === minPrice && o.max === maxPrice);
  return hit ? hit.key : "custom";
}

/**
 * 걸러 보기에서 켜진 조건 수(용도는 칩 수만큼).
 * @param f 걸러 보기 상태
 * @returns 켜진 조건 수
 */
export function activeCount(f: Filter): number {
  let n = f.uses.length;
  if (f.q !== "") n += 1;
  if (f.sd !== null) n += 1;
  if (f.sgg !== null) n += 1;
  if (f.minPrice !== null || f.maxPrice !== null) n += 1;
  if (f.minFail !== null) n += 1;
  if (f.deadline !== null) n += 1;
  if (f.km !== null) n += 1;
  if (f.pv) n += 1;
  return n;
}

/**
 * 걸러 보기 상태를 한 줄 요약으로 바꾼다.
 * @param f 걸러 보기 상태
 * @returns 요약 문자열 (조건이 없으면 「전체 물건」)
 */
export function summarizeFilter(f: Filter): string {
  const parts: string[] = [];
  if (f.q !== "") parts.push(`검색 「${f.q}」`);
  if (f.sd !== null) parts.push(f.sd);
  if (f.sgg !== null) parts.push(f.sgg);
  for (const c of USE_CHIPS) {
    if (f.uses.includes(c.key)) parts.push(c.label);
  }
  const pk = priceKey(f.minPrice, f.maxPrice);
  if (pk !== "all") {
    const label = PRICE_OPTIONS.find((o) => o.key === pk)?.label;
    parts.push(label !== undefined ? `최저입찰가 ${label}` : "최저입찰가 직접 지정");
  }
  if (f.minFail !== null) parts.push(`유찰 ${f.minFail}회 이상`);
  if (f.deadline === "week") parts.push("이번 주 마감");
  if (f.deadline === "month") parts.push("이번 달 마감");
  if (f.km !== null) parts.push(`새 노선 역 ${f.km}km 안`);
  if (f.pv) parts.push("수의계약 가능");
  return parts.length > 0 ? parts.join(" · ") : "전체 물건";
}

/**
 * 회차의 최저입찰가 표시. 숫자가 없으면 원문(mint) 또는 「없음」.
 * @param r 회차
 * @returns 표시 문자열
 */
export function roundMinText(r: Round): string {
  if (r.min !== undefined) return formatWon(r.min);
  return r.mint ?? "없음";
}

/**
 * 회차의 최저가율 표시.
 * @param r 회차
 * @returns 표시 문자열 (예: "79.5%") 또는 「없음」
 */
export function roundRateText(r: Round): string {
  return r.rate !== undefined ? formatRate(r.rate) : "없음";
}

/**
 * 위치 표지 글자. 건물 위치는 표지를 달지 않는다(빈 문자열).
 * @param geo 위치 등급
 * @returns 표지 글자
 */
export function geoLabel(geo: Unit["geo"]): string {
  if (geo === "approx") return "개략 위치";
  if (geo === "none") return "위치 모름";
  return "건물 위치";
}

/**
 * 용도 표시 이름 — 피드 원문을 용도 칩 이름으로.
 * @param use 피드 use 값
 * @returns 표시 이름
 */
export function useLabel(use: string): string {
  return USE_CHIPS.find((c) => c.use === use)?.label ?? use;
}

/**
 * 최저가율 줄 — 최저가율이 없으면 계산식을 붙이지 않는다.
 * @param r 회차
 * @returns 표시 문자열
 */
export function rateLine(r: Round): string {
  return r.rate !== undefined ? `최저가율 ${formatRate(r.rate)} = 최저입찰가 ÷ 감정가` : "최저가율 없음(감정가 없음)";
}

/**
 * 마감 표시 — 이미 지난 마감에는 「(마감 지남)」을 붙인다.
 * @param be 마감 ISO 문자열
 * @param refYear 기준 해
 * @param now 지금
 * @returns 표시 문자열
 */
export function deadlineText(be: string, refYear: number, now: Date = new Date()): string {
  const past = new Date(be).getTime() < now.getTime();
  return `${formatDate(be, refYear)}${past ? " (마감 지남)" : ""}`;
}
