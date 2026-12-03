import { describe, expect, it } from "vitest";
import { buildLines, buildStations, enrichItems, haversine, stationName } from "./prepare";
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

describe("enrichItems", () => {
  const stations = [
    { i: 0, name: "A(가칭)", line: "L", tier: 1 as const, lat: 37.6, lng: 127.0 },
    { i: 1, name: "B(가칭)", line: "L", tier: 1 as const, lat: 37.7, lng: 127.0 },
  ];
  const it0: FeedItem = { id: "1", nm: "n", sd: "서울특별시", sgg: "성북구", lat: 37.601, lng: 127.0, geo: "building", use: "토지", prpt: "p", fail: 0, stat: "s", pv: false, url: "u", seen: "2026-12-03" };
  const out = enrichItems(
    [it0, { ...it0, id: "2" }, { ...it0, id: "3", geo: "approx" }, { ...it0, id: "4", lat: 37.699, geo: "none" }],
    stations,
  );
  it("가장 가까운 역 · 정수 m", () => {
    expect(out[0].st).toBe(0);
    expect(out[0].d).toBe(111);
  });
  it("같은 건물 수 — building 이고 좌표가 같은 것만", () => expect(out.map((x) => x.g)).toEqual([2, 2, 1, 1]));
  it("none 은 역 · 거리 없음", () => {
    expect(out[3].st).toBeUndefined();
    expect(out[3].d).toBeUndefined();
  });
  it("역이 없으면 st · d 없음", () => expect(enrichItems([it0], [])[0].d).toBeUndefined());
});
