// 빌드 전처리: 피드 + 철도 현황 자료를 받아 public/data/site.json 한 파일을 만든다.
// 실행: npm run prepare-data   (PREPARE_SOURCE_DIR 가 있으면 그 폴더의 같은 이름 파일을 읽는다 — 시험용)
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { buildLines, buildStations, buildUnits, type LinesJson, type RawStation, type SectionsGeojson } from "../src/lib/prepare";
import type { FeedItem, FeedMeta, SiteData, Station, Unit } from "../src/lib/types";

const FEED_BASE = "https://raw.githubusercontent.com/daehyub71/sudogwon-onbid/data/";
const RAIL_BASE = "https://seoul-rail-progress.vercel.app/data/";
const OUT_DIR = path.resolve("public/data");
const MIN_ITEMS = 1000;

/** 파일 하나를 받는다. 원격이면 HTTP 200 이어야 하고, 로컬이면 PREPARE_SOURCE_DIR 에서 읽는다. */
async function load(name: string, base: string, sourceDir: string | undefined): Promise<unknown> {
  let text: string;
  if (sourceDir !== undefined) {
    text = await readFile(path.join(sourceDir, name), "utf8");
  } else {
    const url = base + name;
    const res = await fetch(url);
    if (res.status !== 200) throw new Error(`받기 실패: ${url} → HTTP ${res.status}`);
    text = await res.text();
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`JSON 오류: ${name}`);
  }
}

async function main(): Promise<void> {
  const sourceDir = process.env.PREPARE_SOURCE_DIR;

  const items = (await load("items.json", FEED_BASE, sourceDir)) as FeedItem[];
  const meta = (await load("meta.json", FEED_BASE, sourceDir)) as FeedMeta;
  const stationsJson = (await load("stations.json", RAIL_BASE, sourceDir)) as { new: RawStation[] };
  const linesJson = (await load("lines.json", RAIL_BASE, sourceDir)) as LinesJson;
  const sectionsGeojson = (await load("sections.geojson", RAIL_BASE, sourceDir)) as SectionsGeojson;

  if (meta.schema_version !== 1 && meta.schema_version !== 2) {
    throw new Error(`schema_version 이 1 또는 2 가 아니다: ${meta.schema_version}`);
  }
  if (!Array.isArray(items) || items.length < MIN_ITEMS) {
    throw new Error(`물건이 ${MIN_ITEMS}건 미만이다: ${Array.isArray(items) ? items.length : 0}건 — 빈 사이트를 내지 않는다`);
  }
  if (!Array.isArray(stationsJson.new)) throw new Error("stations.json 에 new 배열이 없다");

  const lines = buildLines(linesJson, sectionsGeojson);
  const stations: Station[] = buildStations(stationsJson.new, lines);
  const units: Unit[] = buildUnits(items, stations);

  const site: SiteData = { meta, stations, lines, items: units };
  const json = JSON.stringify(site);
  await mkdir(OUT_DIR, { recursive: true });
  await writeFile(path.join(OUT_DIR, "site.json"), json, "utf8");

  const mb = (Buffer.byteLength(json, "utf8") / 1024 / 1024).toFixed(2);
  console.log(`site.json: 회차 ${items.length} · 물건 ${units.length} · 역 ${stations.length} · 구간 ${lines.length} · ${mb} MB`);
}

main().catch((err: unknown) => {
  const msg = err instanceof Error ? err.message : String(err);
  console.error(`prepare-data 실패: ${msg}`);
  process.exit(1);
});
