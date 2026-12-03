// 지도 컴포넌트 계약 — 주 세션이 고정한다. DESIGN §3 · §4 · §5.
import type { LineFeature, Station, UnitView } from "@/lib/types";

export interface MapViewProps {
  units: UnitView[]; // 걸러 보기를 지난 물건(geo none 은 지도에 그리지 않는다)
  stations: Station[];
  lines: LineFeature[];
  selectedUid: string | null;
  onSelect: (uid: string) => void; // 점을 누르면
  /** 고른 물건이 있고 km 걸러 보기가 켜져 있으면 그 물건의 가까운 역 둘레에 반지름 km 원 */
  ring: { lat: number; lng: number; km: number } | null;
  /** 높이는 부모가 정한다(데스크톱 560 · 고른 화면 720 · 휴대폰 전체). 지도는 부모를 꽉 채운다 */
  className?: string;
}
