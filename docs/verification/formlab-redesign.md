# FormLab Lounge Chair 검증 기록

2026-12-27 · kraken · [승인된 기획안](../formlab-redesign-plan.md)

## 캡처와 비교

- [데스크톱](../../portfolio/screen-desktop.png) · [모바일 기본](../../portfolio/screen-mobile.png) · [모바일 추천 조합](../../portfolio/screen-mobile-presets.png) · [모바일 크게 보기](../../portfolio/screen-mobile-large.png)
- [피콕](../../portfolio/thumbnail-peacock.jpg) · [오트밀](../../portfolio/thumbnail-oat.jpg) · [약 15초 무음 데모](../../portfolio/demo-15s.mp4)
- 변경 전 화면은 Git `c678d69`의 같은 경로에 있다. 데스크톱은 기존과 같은 3200×2000 이미지다. 모바일은 같은 폭 780px에서 기존 전체 페이지 2142px와 새 첫 화면 1688px를 상단 기준으로 비교한다. 데모는 실제 조작을 캡처한 뒤 시간을 편집한 1440×900 MP4다. 실시간 성능 측정에는 사용하지 않았다.

기본 카메라에서 의자 높이는 무대 높이의 약 68%다. 피콕·오트밀·잉크와 정면·측면·상단을 확인했다. 바닥과 접지 그림자가 겹쳐 깨지던 844×390 화면을 수정 후 다시 확인했다. 이미지 15장에는 같은 모델과 조명을 썼다. 원단은 등받이 단추와 봉제선, 프레임은 앞다리, 금속은 앞다리 체결부를 확대했다. WebP 합계는 34,530바이트다.

## 자동 검증

| 항목 | 결과 |
|---|---|
| TypeScript, ESLint, 프로덕션 빌드 | 통과. Vite가 지연 로드하는 3D 청크의 압축 전 크기 경고를 출력함 |
| Vitest | 3개 파일, 45개 통과 |
| Playwright | Chromium SwiftShader, 작업자 2개, 47개 통과 |
| 화면 | 1440×900, 1280×720, 768×1024, 390×844, 360×740에서 가로 넘침 없음. 표시된 버튼과 입력의 크기 44×44px 이상, 화면 경계와 중심점 클릭 확인 |
| 모바일 | 390×844 및 360×740 기본 편집 영역의 스크롤 초과 높이 0px. 320×568에서 터치 드래그로 회전과 패널 스크롤 분리 확인. 844×390 좌우 분할 확인 |
| 접근성 | 메인, 저장 창, 모바일 추천 및 시점 메뉴에서 axe 위반 0건. 키보드 이동, Escape, 초점 복귀, 모션 감소 확인 |
| 상태 | v1 저장과 해시 복원, 원단 단독 변경, 세 소재 일괄 적용, 재편집, 저장과 링크 복원, 로딩 중 연속 선택, 복사·저장·WebGL·모델 오류 확인 |
| 렌더링 | 회전·확대 유지, 유휴 렌더 정지, 50회 교체 후 geometry·texture·program 수 동일. 삼각형 50,000개 및 draw call 40회 이내 |

## 성능

[이전 검증](formlab-mvp.md)과 같은 Windows, NVIDIA GeForce RTX 4060 Ti, Chromium headless, 1440×900, 프로덕션 빌드, 캐시 해제, 10Mbps, RTT 80ms 조건이다. JS와 CSS는 gzip 환산, 그 외 파일은 응답 본문 크기로 합산했다. 폼은 소재 입력이 DOM에 연결되는 시점, 3D는 첫 렌더 후 기본 시점 버튼이 나타나는 시점이다.

| 항목 | 1회 | 2회 | 3회 | 목표 |
|---|---:|---:|---:|---:|
| 초기 전송량 | 1,416 KiB | 1,416 KiB | 1,416 KiB | ≤ 1,536 KiB |
| 폼 | 458 ms | 301 ms | 302 ms | ≤ 1,500 ms |
| 3D | 2,554 ms | 1,840 ms | 1,879 ms | ≤ 5,000 ms |

## 재현

1. `npm run typecheck`, `npm run lint`, `npm run test:unit`, `npm run build`를 순서대로 실행한다.
2. 빌드한 작업 트리에서 `npm run preview -- --port 4173 --strictPort`를 실행한다. 다른 터미널에서 `npm run test:e2e -- --workers=2`와 `node scripts/measure.mjs`를 실행한다.
3. `node scripts/capture.mjs`는 점검용 화면을 test-results에 남긴다. `--portfolio` 옵션은 포트폴리오 PNG를 교체한다. `node scripts/demo.mjs`는 로컬 Chrome의 H.264 녹화 지원이 필요하다.
4. 모델과 조명을 바꾸면 `npm run dev -- --port 5278 --strictPort`에서 `node scripts/render.mjs`로 포스터, OG 이미지, 의자 사진, 소재 확대 이미지를 다시 만든 뒤 빌드한다. 각 스크립트의 서버 주소는 `FORMLAB_URL`로 지정할 수 있다.

## 직접 확인이 필요한 항목

- 처음 보는 3명에게 설명 없이 망고 원단만 적용하고 이어서 망고·월넛 조합을 적용하도록 요청한다. 한 명이라도 혼동하면 명칭과 배치를 다시 검토한다.
- 실물 휴대폰에서 회전·핀치·스크롤 충돌, 안전 여백, 장시간 사용 발열을 점검한다.
- NVDA·VoiceOver 수동 낭독, Safari·Firefox 및 저사양 GPU는 검증하지 않았다. 자동 접근성 검사는 모든 상태의 대비를 보증하지 않는다.
