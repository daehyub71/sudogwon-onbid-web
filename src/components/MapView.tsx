"use client";
// 자리표시 — 지도 담당 작업이 이 파일을 실제 지도로 바꾼다.
import type { MapViewProps } from "./mapTypes";

export default function MapView({ className }: MapViewProps) {
  return <div className={className} style={{ background: "#E6EAEE" }} aria-label="지도" />;
}
