# 디자인 QA 수정 계획서 (기능 QA — 전체 화면)

피그마 QA 2차 ⚒️ 전체 페이지(회원가입/로그인, 대시보드, 내역, 폴더, 납부관리, 더보기)의
기능(Function) 코멘트 vs 실제 코드 비교 결과. 일치하는 항목은 표에서 뺐다. 수정 끝난 항목은
지운다. 번호는 다시 매기지 않아도 됨. QA 1차 페이지는 범위에서 뺐다(2차로 대체된 것으로 추정).

검증: `npx tsc --noEmit` / `npx eslint src App.tsx`

---

## 납부관리 화면

| # | QA 항목 (중요도) | 피그마 기대값 | 코드 현황 | 위치 |
|---|---|---|---|---|
| 9 | 0원 회비 마감 시 내역 생성 (★★) | 0원이어도 수입 내역 1건으로 생성 | 프론트는 `closeDues()` API만 호출, 0원 분기는 프론트에 없음 — 백엔드 쪽 확인 필요 | [duesService.ts:246-250](../../src/services/duesService.ts) |

---

## 더보기 화면

| # | QA 항목 (중요도) | 피그마 기대값 | 코드 현황 | 위치 |
|---|---|---|---|---|
| 27 | 보고서 공유하기 (★★★) | 보고서를 웹뷰 형태로 공유 | `Share.share()`로 제목/수입/지출 텍스트만 공유, 보고서 본체는 공유 안 됨 | [ReportByLedgerDetailScreen.tsx:108-117](../../src/screens/Report/ReportByLedgerDetailScreen.tsx), [ReportByPeriodDetailScreen.tsx:107-116](../../src/screens/Report/ReportByPeriodDetailScreen.tsx) |
| 28 | 보관 기록 표기(개수 → 용량) (★) | 보관 기록의 데이터 용량 표기 | `ArchiveSummary`에 `ledgerCount`/`entryCount`만 있고 용량(byte) 필드가 없음 — 백엔드 확인 필요 | [archive.ts:1-12](../../src/types/archive.ts) |
| 29 | 검색 방식(인라인 vs 별도 화면) (★★) | [내역] 검색처럼 기존 리스트를 그 자리에서 키워드로 필터링 | `LedgerSearchScreen` 등 별도 화면으로 이동해서 결과를 새로 보여주는 방식 — 구조 변경 필요, 먼저 상의 | [LedgerSearchScreen.tsx:116-150](../../src/screens/Folder/LedgerSearchScreen.tsx) |

---

## 참고: 바로 고치지 말고 먼저 상의할 것

- **등록 내역 없는 장부 보관 차단** (폴더): "내역이 없으면 보관 불가" 헬프 메시지가 어디서
  오는지 프론트에서 못 찾음 — 백엔드 응답(에러) 기반일 가능성, 백엔드 쪽 확인 필요.
- **보관 기록 용량 표기**: 위 #28. 프론트 타입에 필드 자체가 없어서 API 응답 스키마 변경이
  선행되어야 함.
- **검색 방식 변경**: 위 #29. 단순 버그 수정이 아니라 화면 구조(별도 검색 화면 → 인라인 필터)를
  바꾸는 작업이라 범위 산정 먼저 필요.
- **0원 회비 마감 시 내역 생성**: 위 #9. 프론트에 분기가 없어 백엔드가 처리하는 것으로 보임,
  백엔드 쪽 확인 필요.
