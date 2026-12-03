import { describe, expect, it } from "vitest";
import { DEFAULT_FILTER, applyFilter, currentRound, parseQuery, toQuery } from "./filter";
import type { Filter, Round, Unit, UnitView } from "./types";

const round = (o: Partial<Round> = {}): Round => ({
  id: "x:1", min: 960000000, rate: 0.795, fail: 6, stat: "입찰준비중",
  bs: "2026-12-07T10:00:00+09:00", be: "2026-12-09T17:00:00+09:00", pv: true, url: "https://www.onbid.co.kr/", ...o,
});
// 회차 하나짜리 물건. r 로 그 회차 값을 바꾼다.
const mk = (o: Partial<Unit>, r: Partial<Round> = {}): Unit => ({
  uid: "x", nm: "서울특별시 성북구 하월곡동 88-500 토지 및 건물", sd: "서울특별시", sgg: "성북구", emd: "하월곡동",
  lat: 37.6, lng: 127.03, geo: "building", use: "상가용및업무용건물", prpt: "압류재산", apr: 1208080000, seen: "2026-12-03",
  st: 0, d: 120, g: 1, ...o, rounds: o.rounds ?? [round(r)],
});
const NOW = new Date("2026-12-03T10:00:00+09:00");
const f = (o: Partial<Filter>): Filter => ({ ...DEFAULT_FILTER, ...o });
const ids = (xs: UnitView[]) => xs.map((x) => x.uid);

describe("currentRound — 아직 마감 안 된 가장 이른 회차, 없으면 마지막", () => {
  const u = mk({ rounds: [
    round({ id: "u:1", be: "2026-12-01T17:00:00+09:00", min: 300 }),
    round({ id: "u:2", be: "2026-12-08T17:00:00+09:00", min: 270 }),
    round({ id: "u:3", be: "2026-12-10T17:00:00+09:00", min: 243 }),
  ] });
  it("지금 회차", () => expect(currentRound(u, NOW).id).toBe("u:2"));
  it("모두 지났으면 마지막", () => expect(currentRound(u, new Date("2026-12-31T00:00:00+09:00")).id).toBe("u:3"));
  it("마감 없는 회차만 있으면 그 회차", () => expect(currentRound(mk({}, { be: undefined }), NOW).id).toBe("x:1"));
});

describe("applyFilter — 값은 지금 회차 기준", () => {
  const units = [
    mk({ uid: "a" }),
    mk({ uid: "b", sd: "경기도", sgg: "수원시 팔달구", use: "토지", d: 1800 }, { min: 50000000, pv: false, be: "2026-12-20T17:00:00+09:00", fail: 0 }),
    mk({ uid: "c", nm: "인천광역시 미추홀구 용현동 1", sd: "인천광역시", sgg: "미추홀구", emd: "용현동", d: undefined, st: undefined, geo: "approx" }, { min: undefined, mint: "비공개", be: undefined }),
    mk({ uid: "d", d: 600 }, { be: "2026-12-01T17:00:00+09:00", min: 2000000000 }),
    // 지난 회차는 비싸고 지금 회차(12-08)는 싸다 — 지금 회차 값으로 거른다
    mk({ uid: "e", d: 2500, rounds: [
      round({ id: "e:1", be: "2026-12-02T17:00:00+09:00", min: 900000000 }),
      round({ id: "e:2", be: "2026-12-08T17:00:00+09:00", min: 80000000 }),
    ] }),
  ];
  it("cur 를 붙인다", () => expect(applyFilter(units, DEFAULT_FILTER, NOW).find((x) => x.uid === "e")?.cur.id).toBe("e:2"));
  it("기본은 전부, 마감 빠른 순(지난 것 · 없는 것은 뒤로)", () =>
    expect(ids(applyFilter(units, DEFAULT_FILTER, NOW))).toEqual(["e", "a", "b", "d", "c"]));
  it("시도", () => expect(ids(applyFilter(units, f({ sd: "경기도" }), NOW))).toEqual(["b"]));
  it("검색은 물건명 · 시군구 · 읍면동", () => {
    expect(ids(applyFilter(units, f({ q: "용현" }), NOW))).toEqual(["c"]);
    expect(ids(applyFilter(units, f({ q: "팔달" }), NOW))).toEqual(["b"]);
  });
  it("용도 칩", () => expect(ids(applyFilter(units, f({ uses: ["land"] }), NOW))).toEqual(["b"]));
  it("역 거리 1km — 거리 없는 물건 제외", () =>
    expect(ids(applyFilter(units, f({ km: 1, sort: "station" }), NOW))).toEqual(["a", "d"]));
  it("가격 범위 — 지금 회차 최저입찰가, 숫자가 없으면 제외", () => {
    expect(ids(applyFilter(units, f({ minPrice: 100000000, maxPrice: 1000000000 }), NOW))).toEqual(["a"]);
    expect(ids(applyFilter(units, f({ maxPrice: 100000000 }), NOW))).toEqual(["e", "b"]);
  });
  it("마감 이번 주 · 이번 달", () => {
    expect(ids(applyFilter(units, f({ deadline: "week" }), NOW))).toEqual(["e", "a"]);
    expect(ids(applyFilter(units, f({ deadline: "month" }), NOW))).toEqual(["e", "a", "b"]);
  });
  it("수의계약 · 유찰 횟수", () => {
    expect(ids(applyFilter(units, f({ pv: true }), NOW))).toEqual(["e", "a", "d", "c"]);
    expect(ids(applyFilter(units, f({ minFail: 1 }), NOW))).toEqual(["e", "a", "d", "c"]);
  });
  it("정렬 — 가격 · 역 거리, 값 없으면 뒤, 같으면 uid", () => {
    expect(ids(applyFilter(units, f({ sort: "price" }), NOW))).toEqual(["b", "e", "a", "d", "c"]);
    expect(ids(applyFilter(units, f({ sort: "station" }), NOW))).toEqual(["a", "d", "b", "e", "c"]);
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
