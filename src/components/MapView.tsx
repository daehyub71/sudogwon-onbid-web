"use client";
import "leaflet/dist/leaflet.css";
import L, { type PathOptions } from "leaflet";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Circle,
  CircleMarker,
  MapContainer,
  Marker,
  Polyline,
  TileLayer,
  Tooltip,
  useMap,
  useMapEvents,
} from "react-leaflet";
import Supercluster from "supercluster";

import type { LineFeature, Station, Tier, UnitView } from "@/lib/types";

import type { MapViewProps } from "./mapTypes";

// 색 · 상수 — DESIGN §3 · §4 · §5 확정값
const ORANGE = "#D9600B"; // 노선 · 새 역
const BLUE = "#1F5FBF"; // 물건 · 묶음 · 반경
const INK = "#17202B"; // 글자 · 고른 물건 테두리
const LINE_BORDER = "#DDE2E8";
// 바탕 지도 (SPEC D17): 빌드 때 NEXT_PUBLIC_CARTO_KEY 가 있으면 CARTO 밝은 지도(키 필요, 도메인 제한),
// 없으면(로컬 · 검사) OSM 표준 타일을 회색조로.
const CARTO_KEY = process.env.NEXT_PUBLIC_CARTO_KEY ?? "";
const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
const TILE = CARTO_KEY
  ? {
      url: `https://basemaps.cartocdn.com/rastertiles/light_all/{z}/{x}/{y}{r}.png?key=${encodeURIComponent(CARTO_KEY)}`,
      attribution: `${OSM_ATTRIBUTION}, &copy; <a href="https://carto.com/attribution/">CARTO</a>`,
      className: undefined,
    }
  : { url: "https://tile.openstreetmap.org/{z}/{x}/{y}.png", attribution: OSM_ATTRIBUTION, className: "tiles-gray" };
const MAX_ZOOM = 18;
const FLY_MIN_ZOOM = 15;

/** 물건 점에 실어 두는 값 (supercluster 속성) */
interface UnitProps {
  uid: string;
  geo: "building" | "approx";
}

/** 현재 지도 범위 */
interface View {
  bounds: [number, number, number, number]; // west, south, east, north
  zoom: number;
}

const LINE_STYLE: Record<Tier, PathOptions> = {
  1: { weight: 4 },
  2: { weight: 3, dashArray: "8 6" },
  3: { weight: 2.5, dashArray: "2 6", lineCap: "round" },
};

/** 지금 지도의 범위와 정수 줌 */
function readView(map: L.Map): View {
  const b = map.getBounds();
  return {
    bounds: [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()],
    zoom: Math.round(map.getZoom()),
  };
}

const clusterIconCache = new Map<string, L.DivIcon>();

/** 묶음 원 아이콘 — 건수에 따라 지름을 정하고 같은 모양은 캐시한다 */
function clusterIcon(count: number): L.DivIcon {
  const size = count < 100 ? 34 : count < 1000 ? 42 : 50;
  const label = count.toLocaleString("en-US");
  const key = `${size}:${label}`;
  let icon = clusterIconCache.get(key);
  if (!icon) {
    icon = L.divIcon({
      className: "",
      html:
        `<div style="box-sizing:border-box;width:${size}px;height:${size}px;border-radius:50%;` +
        `background:rgba(31,95,191,0.88);border:3px solid #FFFFFF;color:#FFFFFF;` +
        `font:700 13px/1 system-ui,sans-serif;display:flex;align-items:center;justify-content:center;">` +
        `${label}</div>`,
      iconSize: [size, size],
      iconAnchor: [size / 2, size / 2],
    });
    clusterIconCache.set(key, icon);
  }
  return icon;
}

/** 지도에 그릴 물건(geo none 제외)으로 supercluster 인덱스를 만든다 */
function buildIndex(units: UnitView[]): Supercluster<UnitProps> {
  const index = new Supercluster<UnitProps>({ radius: 60, maxZoom: 17 });
  index.load(
    units.map((u) => ({
      type: "Feature" as const,
      properties: { uid: u.uid, geo: u.geo as "building" | "approx" },
      geometry: { type: "Point" as const, coordinates: [u.lng, u.lat] },
    })),
  );
  return index;
}

function LinesLayer({ lines }: { lines: LineFeature[] }) {
  return (
    <>
      {lines.map((line) => (
        <Polyline
          key={line.sectionId}
          positions={line.coords}
          pathOptions={{ color: ORANGE, opacity: 0.9, ...LINE_STYLE[line.tier] }}
        >
          <Tooltip sticky>{line.line}</Tooltip>
        </Polyline>
      ))}
    </>
  );
}

function StationsLayer({ stations }: { stations: Station[] }) {
  return (
    <>
      {stations.map((s) => (
        <CircleMarker
          key={s.i}
          center={[s.lat, s.lng]}
          radius={5}
          pathOptions={{ color: ORANGE, weight: 2.5, fillColor: "#FFFFFF", fillOpacity: 1 }}
        >
          <Tooltip>{`${s.name} · ${s.line}`}</Tooltip>
        </CircleMarker>
      ))}
    </>
  );
}

function UnitPoint({
  unit,
  selected,
  onSelect,
}: {
  unit: UnitView;
  selected: boolean;
  onSelect: (uid: string) => void;
}) {
  const approx = unit.geo === "approx";
  const name = unit.nm.slice(0, 30);
  const label = approx ? `${name} · 개략 위치` : name;
  const pathOptions: PathOptions = selected
    ? { color: INK, weight: 3, fillColor: approx ? "#FFFFFF" : BLUE, fillOpacity: 1 }
    : approx
      ? { color: BLUE, weight: 2.5, fillColor: "#FFFFFF", fillOpacity: 1 }
      : { color: "#FFFFFF", weight: 2, fillColor: BLUE, fillOpacity: 1 };
  return (
    <CircleMarker
      center={[unit.lat, unit.lng]}
      radius={selected ? 10 : 7}
      pathOptions={pathOptions}
      eventHandlers={{ click: () => onSelect(unit.uid) }}
    >
      <Tooltip>{label}</Tooltip>
    </CircleMarker>
  );
}

interface UnitsLayerProps {
  byUid: Map<string, UnitView>;
  index: Supercluster<UnitProps>;
  selectedUid: string | null;
  onSelect: (uid: string) => void;
}

/** 묶음 · 낱개 물건 점. 지도 이동 · 줌마다 현재 범위로 다시 계산한다 */
function UnitsLayer({ byUid, index, selectedUid, onSelect }: UnitsLayerProps) {
  const map = useMap();
  const [view, setView] = useState<View>(() => readView(map));

  const update = useCallback(() => setView(readView(map)), [map]);

  useMapEvents({ moveend: update });

  const items = useMemo(
    () => index.getClusters(view.bounds, view.zoom),
    [index, view],
  );

  const openCluster = (clusterId: number, lat: number, lng: number) => {
    const expandZoom = index.getClusterExpansionZoom(clusterId);
    const leaves = index.getLeaves(clusterId, Infinity);
    const first = leaves[0];
    if (!first) return;
    const [fx, fy] = first.geometry.coordinates;
    const samePlace = leaves.every(
      (l) => l.geometry.coordinates[0] === fx && l.geometry.coordinates[1] === fy,
    );
    if (expandZoom > MAX_ZOOM || samePlace) {
      onSelect(first.properties.uid);
    } else {
      map.setView([lat, lng], expandZoom);
    }
  };

  const selected = selectedUid ? byUid.get(selectedUid) : undefined;

  return (
    <>
      {items.map((f) => {
        const [lng, lat] = f.geometry.coordinates;
        if ("cluster" in f.properties && f.properties.cluster) {
          const clusterId = f.properties.cluster_id;
          const count = f.properties.point_count;
          return (
            <Marker
              key={`c${clusterId}`}
              position={[lat, lng]}
              icon={clusterIcon(count)}
              eventHandlers={{ click: () => openCluster(clusterId, lat, lng) }}
            />
          );
        }
        const uid = f.properties.uid;
        if (uid === selectedUid) return null; // 고른 물건은 맨 아래 따로 그린다
        const unit = byUid.get(uid);
        if (!unit) return null;
        return <UnitPoint key={`u${uid}`} unit={unit} selected={false} onSelect={onSelect} />;
      })}
      {selected && <UnitPoint unit={selected} selected onSelect={onSelect} />}
    </>
  );
}

/** 지도 왼쪽 아래 범례 — 색에만 기대지 않도록 선 모양 · 원 모양을 그대로 보인다 */
function Legend() {
  const rowStyle = { display: "flex", alignItems: "center", gap: 8, whiteSpace: "nowrap" as const };
  const sampleWidth = 36;
  return (
    <div
      style={{
        position: "absolute",
        left: 12,
        bottom: 12,
        zIndex: 1000,
        background: "#FFFFFF",
        border: `1px solid ${LINE_BORDER}`,
        borderRadius: 10,
        padding: 10,
        fontSize: 12,
        color: INK,
        lineHeight: 1.4,
        display: "grid",
        gap: 6,
      }}
    >
      <div style={rowStyle}>
        <svg width={sampleWidth} height={10} aria-hidden="true">
          <line x1={2} y1={5} x2={sampleWidth - 2} y2={5} stroke={ORANGE} strokeWidth={4} />
        </svg>
        공사 중
      </div>
      <div style={rowStyle}>
        <svg width={sampleWidth} height={10} aria-hidden="true">
          <line
            x1={2}
            y1={5}
            x2={sampleWidth - 2}
            y2={5}
            stroke={ORANGE}
            strokeWidth={3}
            strokeDasharray="8 6"
          />
        </svg>
        확정 계획
      </div>
      <div style={rowStyle}>
        <svg width={sampleWidth} height={10} aria-hidden="true">
          <line
            x1={2}
            y1={5}
            x2={sampleWidth - 2}
            y2={5}
            stroke={ORANGE}
            strokeWidth={2.5}
            strokeDasharray="2 6"
            strokeLinecap="round"
          />
        </svg>
        구상
      </div>
      <div style={rowStyle}>
        <svg width={16} height={16} aria-hidden="true">
          <circle cx={8} cy={8} r={7} fill={BLUE} />
        </svg>
        건물 위치
      </div>
      <div style={rowStyle}>
        <svg width={16} height={16} aria-hidden="true">
          <circle cx={8} cy={8} r={6} fill="#FFFFFF" stroke={BLUE} strokeWidth={2.5} />
        </svg>
        개략 위치
      </div>
      <div style={rowStyle}>
        <span
          aria-hidden="true"
          style={{
            boxSizing: "border-box",
            width: 22,
            height: 22,
            borderRadius: "50%",
            background: "rgba(31,95,191,0.88)",
            border: "2px solid #FFFFFF",
            boxShadow: `0 0 0 1px ${BLUE}`,
            color: "#FFFFFF",
            font: "700 10px/1 system-ui, sans-serif",
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          N
        </span>
        여러 건
      </div>
    </div>
  );
}

/** 고른 물건이 바뀌면 그 자리로 이동. 선택 해제 때는 움직이지 않는다 */
function SelectionFlyTo({
  byUid,
  selectedUid,
}: {
  byUid: Map<string, UnitView>;
  selectedUid: string | null;
}) {
  const map = useMap();
  const byUidRef = useRef(byUid);

  useEffect(() => {
    byUidRef.current = byUid;
  });

  useEffect(() => {
    if (!selectedUid) return;
    const unit = byUidRef.current.get(selectedUid);
    if (!unit) return;
    map.flyTo([unit.lat, unit.lng], Math.max(map.getZoom(), FLY_MIN_ZOOM));
  }, [selectedUid, map]);

  return null;
}

export default function MapView({
  units,
  stations,
  lines,
  selectedUid,
  onSelect,
  ring,
  className,
}: MapViewProps) {
  const geoUnits = useMemo(() => units.filter((u) => u.geo !== "none"), [units]);
  const index = useMemo(() => buildIndex(geoUnits), [geoUnits]);
  const byUid = useMemo(() => new Map(geoUnits.map((u) => [u.uid, u] as const)), [geoUnits]);

  return (
    <div
      className={className}
      role="region"
      aria-label="공매 물건 지도"
      style={{ position: "relative", width: "100%" }}
    >
      <MapContainer
        center={[37.5, 126.99]}
        zoom={10}
        minZoom={9}
        maxZoom={MAX_ZOOM}
        scrollWheelZoom
        style={{ height: "100%", width: "100%" }}
      >
        <TileLayer url={TILE.url} attribution={TILE.attribution} className={TILE.className} />
        <LinesLayer lines={lines} />
        <StationsLayer stations={stations} />
        {ring && (
          <Circle
            center={[ring.lat, ring.lng]}
            radius={ring.km * 1000}
            pathOptions={{
              color: BLUE,
              weight: 2,
              dashArray: "6 6",
              fillColor: BLUE,
              fillOpacity: 0.05,
            }}
          />
        )}
        <UnitsLayer
          byUid={byUid}
          index={index}
          selectedUid={selectedUid}
          onSelect={onSelect}
        />
        <SelectionFlyTo byUid={byUid} selectedUid={selectedUid} />
      </MapContainer>
      <Legend />
    </div>
  );
}
