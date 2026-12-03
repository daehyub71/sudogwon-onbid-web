import type { ReactNode } from "react";

interface ChipProps {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
  /** 진한 강조(역 거리 칩) 여부. 기본은 옅은 강조(용도 · 시도 칩). */
  solid?: boolean;
}

/**
 * 누름 상태가 있는 칩 단추. 누르면 켜짐 · 꺼짐이 바뀐다.
 * @param props 상태와 누름 처리
 * @returns 칩 단추
 */
export function Chip({ active, onClick, children, solid = false }: ChipProps) {
  let tone = "border-[#C9D0D8] bg-white text-[#17202B]";
  if (active && solid) tone = "border-[#1F5FBF] bg-[#1F5FBF] font-medium text-white";
  else if (active) tone = "border-[#1F5FBF] bg-[#E8F0FB] font-medium text-[#174A96]";
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`min-h-[36px] shrink-0 rounded-[18px] border px-3.5 text-sm ${tone}`}
    >
      {children}
    </button>
  );
}
