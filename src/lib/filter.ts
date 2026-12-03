import { USE_CHIPS, type Filter, type Round, type SortKey, type Unit, type UnitView, type UseKey } from "./types";

/** 걸러 보기 기본 상태 — 쿼리가 비어 있을 때와 같다. */
export const DEFAULT_FILTER: Filter = {
  q: "",
  sd: null,
  sgg: null,
  uses: [],
  minPrice: null,
  maxPrice: null,
  minFail: null,
  deadline: null,
  km: null,
  pv: false,
  sort: "deadline",
};

const DAY_MS = 86400000;
const USE_KEYS: string[] = USE_CHIPS.map((c) => c.key);
const SORT_KEYS: string[] = ["deadline", "price", "station"];

/** 역 거리 조건이 있으면 역에서 가까운 순이 기본, 없으면 마감 순. */
function defaultSort(km: Filter["km"]): SortKey {
  return km !== null ? "station" : "deadline";
}

/** 값이 없으면(undefined) 뒤로 보낸다. */
function compareNullLast(a: number | undefined, b: number | undefined): number {
  if (a === undefined && b === undefined) return 0;
  if (a === undefined) return 1;
  if (b === undefined) return -1;
  return a - b;
}

/**
 * 지금 회차 — be 가 기준 시각 이후(≥ now)인 회차 중 가장 이른 것. 없으면 마지막 회차.
 * @param u 물건
 * @param now 기준 시각
 * @returns 지금 회차
 */
export function currentRound(u: Unit, now: Date): Round {
  const nowMs = now.getTime();
  let best: { r: Round; t: number } | null = null;
  for (const r of u.rounds) {
    if (r.be === undefined) continue;
    const t = new Date(r.be).getTime();
    if (t >= nowMs && (best === null || t < best.t)) best = { r, t };
  }
  if (best !== null) return best.r;
  return u.rounds[u.rounds.length - 1];
}

/** 마감 정렬 그룹: 0 = 지금 이후 마감, 1 = 이미 지남, 2 = 마감 없음. */
function deadlineGroup(v: UnitView, nowMs: number): { group: number; t: number | undefined } {
  const be = v.cur.be;
  if (be === undefined) return { group: 2, t: undefined };
  const t = Date.parse(be);
  return t >= nowMs ? { group: 0, t } : { group: 1, t };
}

function sortUnits(items: UnitView[], sort: SortKey, nowMs: number): UnitView[] {
  return items.slice().sort((a, b) => {
    let c = 0;
    if (sort === "deadline") {
      const ga = deadlineGroup(a, nowMs);
      const gb = deadlineGroup(b, nowMs);
      c = ga.group - gb.group || compareNullLast(ga.t, gb.t);
    } else if (sort === "price") {
      c = compareNullLast(a.cur.min, b.cur.min);
    } else {
      c = compareNullLast(a.d, b.d);
    }
    if (c !== 0) return c;
    return a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0;
  });
}

/**
 * 걸러 보기 조건을 적용하고 정렬한다. 가격·유찰·수의계약·마감은 지금 회차(cur) 값으로 보고,
 * 시도·시군구·용도·검색·역 거리는 물건 값으로 본다.
 * @param units 물건 목록
 * @param filter 걸러 보기 상태
 * @param now 기준 시각 (지금 회차와 마감 조건, 정렬 기준)
 * @returns cur 를 붙인 조건 통과 물건을 정렬한 새 배열
 */
export function applyFilter(units: Unit[], filter: Filter, now: Date): UnitView[] {
  const nowMs = now.getTime();
  const q = filter.q.toLowerCase();
  const useNames = new Set<string>(
    filter.uses.map((k) => USE_CHIPS.find((c) => c.key === k)?.use ?? ""),
  );
  const deadlineDays = filter.deadline === "week" ? 7 : filter.deadline === "month" ? 30 : null;
  const hasPrice = filter.minPrice !== null || filter.maxPrice !== null;

  const views: UnitView[] = units.map((u) => ({ ...u, cur: currentRound(u, now) }));
  const kept = views.filter((it) => {
    if (filter.sd !== null && it.sd !== filter.sd) return false;
    if (filter.sgg !== null && it.sgg !== filter.sgg) return false;
    if (filter.uses.length > 0 && !useNames.has(it.use)) return false;
    if (hasPrice) {
      const min = it.cur.min;
      if (min === undefined) return false;
      if (filter.minPrice !== null && min < filter.minPrice) return false;
      if (filter.maxPrice !== null && min > filter.maxPrice) return false;
    }
    if (filter.minFail !== null && it.cur.fail < filter.minFail) return false;
    if (filter.pv && !it.cur.pv) return false;
    if (deadlineDays !== null) {
      if (it.cur.be === undefined) return false;
      const t = Date.parse(it.cur.be);
      if (t < nowMs || t > nowMs + deadlineDays * DAY_MS) return false;
    }
    if (filter.km !== null && (it.d === undefined || it.d > filter.km * 1000)) return false;
    if (q !== "") {
      const hit = [it.nm, it.sgg, it.emd ?? ""].some((s) => s.toLowerCase().includes(q));
      if (!hit) return false;
    }
    return true;
  });

  return sortUnits(kept, filter.sort, nowMs);
}

function isUseKey(k: string): k is UseKey {
  return USE_KEYS.includes(k);
}

function nonNegInt(v: string | null): number | null {
  return v !== null && /^\d+$/.test(v) ? Number(v) : null;
}

/**
 * 주소창 쿼리 문자열을 걸러 보기 상태로 바꾼다. 이상한 값은 무시한다.
 * @param qs 쿼리 문자열 (앞의 ? 는 있어도 된다)
 * @returns 걸러 보기 상태
 */
export function parseQuery(qs: string): Filter {
  const p = new URLSearchParams(qs.startsWith("?") ? qs.slice(1) : qs);
  const kmRaw = p.get("km");
  const km = kmRaw === "0.5" || kmRaw === "1" || kmRaw === "2" ? (Number(kmRaw) as 0.5 | 1 | 2) : null;
  const uses = [...new Set((p.get("uses") ?? "").split(",").filter(isUseKey))] as UseKey[];
  const dl = p.get("deadline");
  const sortRaw = p.get("sort");
  return {
    q: p.get("q") ?? "",
    sd: p.get("sd") || null,
    sgg: p.get("sgg") || null,
    uses,
    minPrice: nonNegInt(p.get("minPrice")),
    maxPrice: nonNegInt(p.get("maxPrice")),
    minFail: nonNegInt(p.get("minFail")),
    deadline: dl === "week" || dl === "month" ? dl : null,
    km,
    pv: p.get("pv") === "1",
    sort: sortRaw !== null && SORT_KEYS.includes(sortRaw) ? (sortRaw as SortKey) : defaultSort(km),
  };
}

/**
 * 걸러 보기 상태를 주소창 쿼리 문자열로 바꾼다. 기본값과 같은 항목은 넣지 않는다.
 * @param f 걸러 보기 상태
 * @returns 앞의 ? 없는 쿼리 문자열 (기본 상태면 "")
 */
export function toQuery(f: Filter): string {
  const parts: string[] = [];
  const add = (k: string, v: string): void => {
    parts.push(`${k}=${encodeURIComponent(v)}`);
  };
  if (f.q !== "") add("q", f.q);
  if (f.sd !== null) add("sd", f.sd);
  if (f.sgg !== null) add("sgg", f.sgg);
  if (f.uses.length > 0) parts.push(`uses=${f.uses.join(",")}`);
  if (f.minPrice !== null) add("minPrice", String(f.minPrice));
  if (f.maxPrice !== null) add("maxPrice", String(f.maxPrice));
  if (f.minFail !== null) add("minFail", String(f.minFail));
  if (f.deadline !== null) add("deadline", f.deadline);
  if (f.km !== null) add("km", String(f.km));
  if (f.pv) parts.push("pv=1");
  if (f.sort !== defaultSort(f.km)) add("sort", f.sort);
  return parts.join("&");
}
