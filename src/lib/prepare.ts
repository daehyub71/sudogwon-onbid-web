import type { FeedItem, LineFeature, Round, Station, Tier, Unit } from "./types";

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

/** 피드 id 의 물건관리번호 — ':' 앞. ':' 이 없으면 id 전체. */
function uidOf(id: string): string {
  const i = id.indexOf(":");
  return i < 0 ? id : id.slice(0, i);
}

/** 회차 정렬: be 오름차순(문자열), be 없는 것 뒤, 같으면 id 오름차순. */
function compareRounds(a: FeedItem, b: FeedItem): number {
  if (a.be === undefined && b.be !== undefined) return 1;
  if (a.be !== undefined && b.be === undefined) return -1;
  if (a.be !== undefined && b.be !== undefined && a.be !== b.be) return a.be < b.be ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/** 피드 한 줄 → 회차. 값이 없는 optional 열은 키를 넣지 않는다. */
function roundOf(it: FeedItem): Round {
  const r: Round = { id: it.id, fail: it.fail, stat: it.stat, pv: it.pv, url: it.url };
  if (it.min !== undefined) r.min = it.min;
  if (it.mint !== undefined) r.mint = it.mint;
  if (it.rate !== undefined) r.rate = it.rate;
  if (it.bs !== undefined) r.bs = it.bs;
  if (it.be !== undefined) r.be = it.be;
  return r;
}

/** 가장 가까운 새 역과 거리(m). 역이 없으면 null. */
function nearestStation(lat: number, lng: number, stations: Station[]): { st: Station; d: number } | null {
  let best: { st: Station; d: number } | null = null;
  for (const st of stations) {
    const d = haversine(lat, lng, st.lat, st.lng);
    if (best === null || d < best.d) best = { st, d };
  }
  return best;
}

/**
 * 피드 한 줄(회차)들을 물건관리번호로 묶어 물건 목록을 만든다 (SPEC D18).
 * 회차는 마감 순으로 정렬하고, 물건 열은 정렬 뒤 첫 회차에서, seen 은 가장 이른 날을 쓴다.
 * 가까운 역(st)·거리(d)는 geo 가 none 이거나 역이 없으면 붙이지 않는다.
 * 같은 건물 수(g)는 geo 가 building 인 물건 중 좌표가 같은 물건 수다.
 * @param feed 피드 items.json 의 회차 줄 목록
 * @param stations 새 역 목록
 * @returns uid 오름차순 물건 목록
 */
export function buildUnits(feed: FeedItem[], stations: Station[]): Unit[] {
  const groups = new Map<string, FeedItem[]>();
  for (const it of feed) {
    const uid = uidOf(it.id);
    const rows = groups.get(uid);
    if (rows === undefined) groups.set(uid, [it]);
    else rows.push(it);
  }

  const ordered = [...groups].map(([uid, rows]) => ({ uid, rows: rows.slice().sort(compareRounds) }));

  const buildingCount = new Map<string, number>();
  for (const { rows } of ordered) {
    const head = rows[0];
    if (head.geo !== "building") continue;
    const key = `${head.lat},${head.lng}`;
    buildingCount.set(key, (buildingCount.get(key) ?? 0) + 1);
  }

  const units: Unit[] = ordered.map(({ uid, rows }) => {
    const head = rows[0];
    const seen = rows.reduce((m, r) => (r.seen < m ? r.seen : m), head.seen);
    const unit: Unit = {
      uid,
      nm: head.nm,
      sd: head.sd,
      sgg: head.sgg,
      lat: head.lat,
      lng: head.lng,
      geo: head.geo,
      use: head.use,
      prpt: head.prpt,
      seen,
      rounds: rows.map(roundOf),
      g: head.geo === "building" ? (buildingCount.get(`${head.lat},${head.lng}`) ?? 1) : 1,
    };
    if (head.emd !== undefined) unit.emd = head.emd;
    if (rows.some((r) => r.bat === true)) unit.bat = true;
    if (head.apr !== undefined) unit.apr = head.apr;
    if (head.geo !== "none") {
      const near = nearestStation(head.lat, head.lng, stations);
      if (near !== null) {
        unit.st = near.st.i;
        unit.d = Math.round(near.d);
      }
    }
    return unit;
  });

  return units.sort((a, b) => (a.uid < b.uid ? -1 : a.uid > b.uid ? 1 : 0));
}
