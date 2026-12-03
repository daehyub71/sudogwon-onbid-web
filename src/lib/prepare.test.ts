import { describe, expect, it } from "vitest";
import { buildLines, buildStations, buildUnits, haversine, stationName } from "./prepare";
import type { FeedItem, LineFeature } from "./types";

// 손으로 만든 작은 입력 — 실데이터 줄이 아니다.
const linesJson = {
  lines: [
    { id: "dongbuk", name: "동북선", sections: [{ id: "dongbuk-1", stage: 5 }] },
    { id: "plan", name: "가상선", sections: [{ id: "plan-1", stage: 3 }, { id: "plan-2", stage: 7 }] },
    { id: "idea", name: "구상선", sections: [{ id: "idea-1", stage: 1 }] },
  ],
};
const sectionsGeojson = {
  features: [
    { properties: { section_id: "dongbuk-1" }, geometry: { type: "MultiLineString", coordinates: [[[127.0, 37.6], [127.03, 37.61]]] } },
    { properties: { section_id: "plan-1" }, geometry: { type: "LineString", coordinates: [[126.7, 37.4], [126.71, 37.41]] } },
    { properties: { section_id: "plan-2" }, geometry: { type: "LineString", coordinates: [[126.8, 37.4], [126.81, 37.41]] } },
    { properties: { section_id: "idea-1" }, geometry: { type: "Point", coordinates: [126.9, 37.5] } },
  ],
};

describe("haversine", () => {
  it("위도 0.01도 ≈ 1,112m", () => expect(Math.round(haversine(37.6, 127.0, 37.61, 127.0))).toBeCloseTo(1112, -1));
});

describe("buildLines", () => {
  const lines = buildLines(linesJson, sectionsGeojson);
  it("개통(7) · 점 도형은 빼고, [lat,lng] 로 바꾸고, LineString 은 한 겹 감싼다", () => {
    expect(lines.map((l) => l.sectionId)).toEqual(["dongbuk-1", "plan-1"]);
    expect(lines[0]).toEqual({ sectionId: "dongbuk-1", line: "동북선", tier: 1, coords: [[[37.6, 127.0], [37.61, 127.03]]] });
    expect(lines[1].tier).toBe(2);
    expect(lines[1].coords).toEqual([[[37.4, 126.7], [37.41, 126.71]]]);
  });
});

describe("stationName", () => {
  it("숫자 · 코드면 노선 새 역", () => {
    expect(stationName("108", "동북선")).toBe("동북선 새 역");
    expect(stationName("SB07", "동북선")).toBe("동북선 새 역");
  });
  it("이름이면 (가칭)", () => expect(stationName("미아사거리", "동북선")).toBe("미아사거리(가칭)"));
});

describe("buildStations — 가장 가까운 구간 꼭짓점의 노선 · 등급", () => {
  const lines: LineFeature[] = buildLines(linesJson, sectionsGeojson);
  const st = buildStations([{ lat: 37.61, lon: 127.029, name: "미아사거리" }, { lat: 37.405, lon: 126.705, name: "939" }], lines);
  it("붙이기", () => {
    expect(st[0]).toEqual({ i: 0, name: "미아사거리(가칭)", line: "동북선", tier: 1, lat: 37.61, lng: 127.029 });
    expect(st[1]).toMatchObject({ i: 1, name: "가상선 새 역", line: "가상선", tier: 2 });
  });
});

describe("buildUnits — 물건관리번호로 회차를 묶는다 (SPEC D18)", () => {
  const stations = [
    { i: 0, name: "A(가칭)", line: "L", tier: 1 as const, lat: 37.6, lng: 127.0 },
    { i: 1, name: "B(가칭)", line: "L", tier: 1 as const, lat: 37.7, lng: 127.0 },
  ];
  const r: FeedItem = { id: "1:20", nm: "n", sd: "서울특별시", sgg: "성북구", emd: "하월곡동", lat: 37.601, lng: 127.0, geo: "building", use: "토지", prpt: "p",
    apr: 1000, min: 900, rate: 0.9, fail: 1, stat: "s", bs: "2026-12-08T10:00:00+09:00", be: "2026-12-10T17:00:00+09:00", pv: false, url: "u2", seen: "2026-12-03" };
  const feed: FeedItem[] = [
    r,
    { ...r, id: "1:10", min: 1000, rate: 1, be: "2026-12-03T17:00:00+09:00", url: "u1", seen: "2026-11-29" },
    { ...r, id: "2:1" },
    { ...r, id: "3:1", geo: "approx" },
    { ...r, id: "4:1", lat: 37.699, geo: "none" },
    { ...r, id: "5:1", be: undefined, bs: undefined },
    { ...r, id: "5:2" },
  ];
  const out = buildUnits(feed, stations);
  it("uid 오름차순, 물건 단위로 묶는다", () => expect(out.map((u) => u.uid)).toEqual(["1", "2", "3", "4", "5"]));
  it("회차는 마감 오름차순 · 마감 없는 것 뒤 · 회차 열만", () => {
    expect(out[0].rounds.map((x) => x.id)).toEqual(["1:10", "1:20"]);
    expect(out[0].rounds[0]).toEqual({ id: "1:10", min: 1000, rate: 1, fail: 1, stat: "s", bs: "2026-12-08T10:00:00+09:00", be: "2026-12-03T17:00:00+09:00", pv: false, url: "u1" });
    expect(out[4].rounds.map((x) => x.id)).toEqual(["5:2", "5:1"]);
  });
  it("물건 열 · seen 은 가장 이른 날 · 회차 열은 물건에 없다", () => {
    expect(out[0]).toMatchObject({ uid: "1", nm: "n", emd: "하월곡동", apr: 1000, seen: "2026-11-29" });
    expect(out[0]).not.toHaveProperty("min");
    expect(out[0]).not.toHaveProperty("id");
  });
  it("가장 가까운 역 · 정수 m", () => {
    expect(out[0].st).toBe(0);
    expect(out[0].d).toBe(111);
  });
  it("같은 건물 수 — 물건 단위, building 이고 좌표가 같은 것만", () => expect(out.map((u) => u.g)).toEqual([3, 3, 1, 1, 3]));
  it("none 은 역 · 거리 없음", () => {
    expect(out[3].st).toBeUndefined();
    expect(out[3].d).toBeUndefined();
  });
  it("역이 없으면 st · d 없음", () => expect(buildUnits([r], [])[0].d).toBeUndefined());
});

describe("buildUnits — 일괄입찰 표식 (피드 v2 bat)", () => {
  const base: FeedItem = { id: "7:1", nm: "n", sd: "서울특별시", sgg: "강남구", lat: 37.5, lng: 127.0, geo: "approx", use: "상가", prpt: "p",
    fail: 0, stat: "s", pv: false, url: "u", seen: "2026-12-03" };

  it("회차 중 하나라도 bat 이 true 면 물건에 bat true", () => {
    const out = buildUnits([{ ...base, id: "7:1", bat: true }, { ...base, id: "7:2" }], []);
    expect(out[0].bat).toBe(true);
  });

  it("bat 이 없으면 물건에 bat 키를 넣지 않는다", () => {
    const out = buildUnits([{ ...base, id: "8:1" }], []);
    expect("bat" in out[0]).toBe(false);
  });
});
