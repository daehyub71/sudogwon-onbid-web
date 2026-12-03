[English](README.md) | [한국어](README_KO.md)

# sudogwon-onbid-web

사이트: https://sudogwon-onbid-web.50vibelog.workers.dev

수도권(서울 · 경기 · 인천) 온비드 부동산 공매 물건을 새 철도 노선 위에 보여 주는 정적 지도 사이트다. 노선은 공사 중 · 확정 계획 · 구상으로 나뉜다.

- 자료: 자매 저장소 [`daehyub71/sudogwon-onbid`](https://github.com/daehyub71/sudogwon-onbid)의 피드(`data` 브랜치, 평일 08:30 갱신)와 [`seoul-rail-progress`](https://seoul-rail-progress.vercel.app)의 공개 자료.
- **추천 · 순위 · 평가 없음.** 사이트는 피드의 사실만 보여 준다. 계산해서 보여 주는 값은 최저가율 하나뿐이다 — `최저입찰가 ÷ 감정가`.
- 공식 자료가 아니다. 입찰 전에 온비드 원문을 확인한다.

## 기능

- **걸러 보기**: 시도, 시군구, 용도, 최저입찰가, 유찰 횟수, 입찰 마감, 수의계약 가능 여부, 새 노선 역과의 거리(0.5 / 1 / 2km).
- **물건 단위 표시**: 물건 하나가 카드 하나다. 피드는 입찰 회차마다 한 줄이므로, 같은 물건관리번호는 묶어서 회차를 표로 보여 준다.
- **최저가율**: `최저입찰가 ÷ 감정가`. 계산식을 옆에 함께 적는다. 둘 중 하나가 없으면 비워 둔다.
- **지도 · 목록**: 휴대폰에서는 탭으로 지도와 목록을 오간다.

## 스택

- Next.js 16 (정적 내보내기) · React 19 · TypeScript (strict) · Tailwind CSS 4
- react-leaflet · supercluster
- Vitest (테스트)
- 호스팅: Cloudflare Workers (static assets)

## 직접 실행하기

```bash
npm install
npm run prepare-data   # 피드와 철도 자료를 받아 public/data/site.json 생성
npm run dev            # 로컬 개발 서버
```

배포 빌드는 `npm run build`(`prepare-data` 실행 뒤 `next build`)다.

검증: `scripts/verify.sh`가 lint · typecheck · test · build 를 차례로 돌리고, 단계마다 한 줄로 요약하며 전체 로그는 `.verify/`에 남긴다.

## 바탕 지도

- 환경 변수 `NEXT_PUBLIC_CARTO_KEY`(CARTO basemaps 키)가 있으면 CARTO Positron 을 쓴다.
- 없으면 OpenStreetMap 표준 타일을 회색조로 보여 준다.
- CARTO 키는 공개 키이므로 CARTO 대시보드에서 사이트 도메인으로 사용을 제한한다. 키 값은 저장소에 커밋하지 않는다.

## 갱신

이 저장소는 Cloudflare Workers (static assets) 에 깃허브로 연동되어 있다. 자매 저장소의 매일 수집이 끝나면 배포 훅이 호출되어 사이트를 다시 빌드한다.

## 출처 및 저작권 표기

- 공매 자료: 온비드(한국자산관리공사), 공공데이터포털(data.go.kr) 경유.
- 좌표 자료: 행정안전부 주소정보 내비게이션용DB.
- 바탕 지도: © OpenStreetMap contributors · © CARTO.
- 철도 공사 현황: 수도권 철도 공사 현황 (`seoul-rail-progress`).

## 한계

- 좌표는 근사치다. 법정동이나 시군구 중심에 놓인 물건은 건물 위치가 아니다.
- 온비드가 개편 전 행정구역 이름을 쓰는 경우가 있어, 일부는 잘못 맞춰질 수 있다.
- 사이트는 마지막 매일 갱신 시점의 피드를 보여 준다. 평일에 갱신이 건너뛰어지면 이전 자료가 그대로 남는다.
- 공식 자료가 아니다. 어떤 행동을 하기 전에는 온비드 원문을 확인한다.

## 라이선스

[MIT](LICENSE)
