import type { FeedItem, Item, LineFeature, Station, Tier } from "./types";

/** lines.json 의 일부 — 구간마다 단계(stage)가 있다. */
export interface LinesJson {
  lines: { id: string; name: string; sections: { id: string; stage: number }[] }[];
}

/** sections.geojson 의 일부 — 구간 id 로 선형을 잇는다. */
export interface SectionsGeojson {
  features: { properties: { section_id: string }; geometry: { type: string; coordinates: unknown } }[];
}

/** stations.json 의 new 원소. */
export interface RawStation {
  lat: number;
  lon: number;
  name: string;
}

const EARTH_RADIUS_M = 6371000;

/**
 * 두 좌표 사이의 대원 거리(하버사인).
 * @returns 거리(m)
 */
export function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const rad = Math.PI / 180;
  const dLat = (lat2 - lat1) * rad;
  const dLng = (lng2 - lng1) * rad;
  const a =
    Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * rad) * Math.cos(lat2 * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.min(1, Math.sqrt(a)));
}

/**
 * 원본 역 이름을 표시 이름으로 바꾼다. 숫자·코드만 있으면 「<노선> 새 역」, 아니면 「(가칭)」을 붙인다.
 * @param raw 원본 이름
 * @param line 노선 이름
 */
export function stationName(raw: string, line: string): string {
  if (/^[A-Za-z]*\d+[A-Za-z]*$/.test(raw)) return `${line} 새 역`;
  return `${raw}(가칭)`;
}

/** 단계 → 등급. 7(개통)과 그 밖은 없다. */
function tierOfStage(stage: number): Tier | null {
  if (stage === 5 || stage === 6) return 1;
  if (stage === 3 || stage === 4) return 2;
  if (stage === 1 || stage === 2) return 3;
  return null;
}

/**
 * lines.json 과 sections.geojson 을 구간 id 로 이어 노선 선형 목록을 만든다.
 * 개통 구간, 점 도형 등은 뺀다. 좌표는 [lng,lat] → [lat,lng] 로 바꾼다.
 * @returns geojson feature 순서대로 된 목록
 */
export function buildLines(linesJson: LinesJson, sectionsGeojson: SectionsGeojson): LineFeature[] {
  const meta = new Map<string, { line: string; tier: Tier }>();
  for (const line of linesJson.lines) {
    for (const sec of line.sections) {
      const tier = tierOfStage(sec.stage);
      if (tier !== null) meta.set(sec.id, { line: line.name, tier });
    }
  }

  const out: LineFeature[] = [];
  for (const feat of sectionsGeojson.features) {
    const sectionId = feat.properties.section_id;
    const m = meta.get(sectionId);
    if (m === undefined) continue;
    const g = feat.geometry;
    let parts: number[][][];
    if (g.type === "LineString") parts = [g.coordinates as number[][]];
    else if (g.type === "MultiLineString") parts = g.coordinates as number[][][];
    else continue;
    const coords = parts.map((part) => part.map(([lng, lat]) => [lat, lng] as [number, number]));
    out.push({ sectionId, line: m.line, tier: m.tier, coords });
  }
  return out;
}

/**
 * 새 역 좌표마다 모든 구간 꼭짓점까지 가장 가까운 구간을 찾아 노선·등급을 붙인다.
 * @throws 구간이 하나도 없으면 오류
 */
export function buildStations(rawNew: RawStation[], lines: LineFeature[]): Station[] {
  if (lines.length === 0) throw new Error("노선 구간이 없어 역에 노선을 붙일 수 없다");
  return rawNew.map((raw, i) => {
    let best = { d: Infinity, line: "", tier: 1 as Tier };
    for (const lf of lines) {
      for (const part of lf.coords) {
        for (const [la, lo] of part) {
          const d = haversine(raw.lat, raw.lon, la, lo);
          if (d < best.d) best = { d, line: lf.line, tier: lf.tier };
        }
      }
    }
    return {
      i,
      name: stationName(raw.name, best.line),
      line: best.line,
      tier: best.tier,
      lat: raw.lat,
      lng: raw.lon,
    };
  });
}

/**
 * 피드 물건에 가장 가까운 새 역(st)·거리(d)를 붙이고, 같은 건물 물건 수(g)를 센다.
 * geo 가 none 이면 역·거리를 붙이지 않는다. 역이 없으면 역·거리도 없다.
 */
export function enrichItems(feed: FeedItem[], stations: Station[]): Item[] {
  const counts = new Map<string, number>();
  for (const it of feed) {
    if (it.geo !== "building") continue;
    const key = `${it.lat},${it.lng}`;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  return feed.map((it) => {
    const g = it.geo === "building" ? (counts.get(`${it.lat},${it.lng}`) ?? 1) : 1;
    const out: Item = { ...it, g };
    if (it.geo === "none" || stations.length === 0) return out;
    let bestSt = stations[0];
    let bestD = Infinity;
    for (const st of stations) {
      if (st === undefined) continue;
      const d = haversine(it.lat, it.lng, st.lat, st.lng);
      if (d < bestD) {
        bestD = d;
        bestSt = st;
      }
    }
    if (bestSt !== undefined) {
      out.st = bestSt.i;
      out.d = Math.round(bestD);
    }
    return out;
  });
}
