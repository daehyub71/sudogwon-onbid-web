# CLAUDE.md

이 저장소는 `../sudogwon-onbid` 의 M5 공매 사이트 웹 코드다. 문서(SPEC §9.1 · PLAN §3.1 · DESIGN.md · TASKS M5)는 `../sudogwon-onbid/docs/` 에 있고 그것이 기준이다.

- 검증은 `scripts/verify.sh` 로 한다 (로그는 `.verify/`).
- 추천·순위·「저평가」 같은 평가 표현 금지.
- 파일명은 ASCII만 쓴다.
- 공개 저장소 — 키 값을 커밋하지 않는다.
- 배포는 Cloudflare Workers (static assets) 정적 배포 (`output: "export"`).
