import { describe, expect, it } from "vitest";
import { DEFAULT_FILTER, applyFilter, parseQuery, toQuery } from "./filter";
import type { Filter, Item } from "./types";

const base: Item = {
  id: "x", nm: "서울특별시 성북구 하월곡동 88-500 토지 및 건물", sd: "서울특별시", sgg: "성북구", emd: "하월곡동",
  lat: 37.6, lng: 127.03, geo: "building", use: "상가용및업무용건물", prpt: "압류재산",
  apr: 1208080000, min: 960000000, rate: 0.795, fail: 6, stat: "입찰준비중",
  bs: "2026-12-07T10:00:00+09:00", be: "2026-12-09T17:00:00+09:00", pv: true, url: "https://www.onbid.co.kr/", seen: "2026-12-03",
  st: 0, d: 120, g: 1,
};
const mk = (o: Partial<Item>): Item => ({ ...base, ...o });
const NOW = new Date("2026-12-03T10:00:00+09:00");
const f = (o: Partial<Filter>): Filter => ({ ...DEFAULT_FILTER, ...o });
const ids = (xs: Item[]) => xs.map((x) => x.id);

describe("applyFilter", () => {
  const items = [
    mk({ id: "a" }),
    mk({ id: "b", sd: "경기도", sgg: "수원시 팔달구", use: "토지", min: 50000000, d: 1800, pv: false, be: "2026-12-20T17:00:00+09:00", fail: 0 }),
    mk({ id: "c", nm: "인천광역시 미추홀구 용현동 1", sd: "인천광역시", sgg: "미추홀구", emd: "용현동", min: undefined, mint: "비공개", d: undefined, st: undefined, be: undefined, geo: "approx" }),
    mk({ id: "d", d: 600, be: "2026-12-01T17:00:00+09:00", min: 2000000000 }),
  ];
  it("기본은 전부, 마감 빠른 순(없는 것 · 지난 것은 뒤로 — 지난 것도 목록엔 남는다)", () =>
    expect(ids(applyFilter(items, DEFAULT_FILTER, NOW))).toEqual(["a", "b", "d", "c"]));
  it("시도", () => expect(ids(applyFilter(items, f({ sd: "경기도" }), NOW))).toEqual(["b"]));
  it("검색은 물건명 · 시군구 · 읍면동", () => {
    expect(ids(applyFilter(items, f({ q: "용현" }), NOW))).toEqual(["c"]);
    expect(ids(applyFilter(items, f({ q: "팔달" }), NOW))).toEqual(["b"]);
  });
  it("용도 칩", () => expect(ids(applyFilter(items, f({ uses: ["land"] }), NOW))).toEqual(["b"]));
  it("역 거리 1km — 거리 없는 물건 제외", () =>
    expect(ids(applyFilter(items, f({ km: 1, sort: "station" }), NOW))).toEqual(["a", "d"]));
  it("가격 범위 — 숫자 최저입찰가가 없으면 범위를 걸 때 제외", () =>
    expect(ids(applyFilter(items, f({ minPrice: 100000000, maxPrice: 1000000000 }), NOW))).toEqual(["a"]));
  it("마감 이번 주 — 지금부터 7일 안, 이미 지난 것 제외", () =>
    expect(ids(applyFilter(items, f({ deadline: "week" }), NOW))).toEqual(["a"]));
  it("마감 이번 달 — 30일 안", () =>
    expect(ids(applyFilter(items, f({ deadline: "month" }), NOW))).toEqual(["a", "b"]));
  it("수의계약 · 유찰 횟수", () => {
    expect(ids(applyFilter(items, f({ pv: true }), NOW))).toEqual(["a", "d", "c"]);
    expect(ids(applyFilter(items, f({ minFail: 1 }), NOW))).toEqual(["a", "d", "c"]);
  });
  it("정렬 — 가격 · 역 거리, 값 없으면 뒤, 같으면 id", () => {
    expect(ids(applyFilter(items, f({ sort: "price" }), NOW))).toEqual(["b", "a", "d", "c"]);
    expect(ids(applyFilter(items, f({ sort: "station" }), NOW))).toEqual(["a", "d", "b", "c"]);
  });
});

describe("쿼리 ↔ 상태", () => {
  it("기본 상태는 빈 쿼리", () => expect(toQuery(DEFAULT_FILTER)).toBe(""));
  it("왕복", () => {
    const s = f({ q: "성북", sd: "서울특별시", sgg: "성북구", uses: ["home", "shop"], minPrice: 1, maxPrice: 2, minFail: 3, deadline: "week", km: 0.5, pv: true, sort: "price" });
    expect(parseQuery(toQuery(s))).toEqual(s);
  });
  it("km 가 있고 정렬이 없으면 역에서 가까운 순", () => expect(parseQuery("km=1").sort).toBe("station"));
  it("이상한 값은 무시", () => expect(parseQuery("km=7&uses=zzz&sort=bad&minPrice=abc")).toEqual(DEFAULT_FILTER));
});
