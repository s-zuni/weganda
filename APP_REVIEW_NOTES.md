# App Review 재제출 가이드 (Guideline 1.4.2 / 5.1.1(i) / 5.1.2(i))

2026-12-01 리젝(빌드 1.0.13 (23)) 대응용. App Store Connect 입력값과 Resolution Center 답변 초안이다.

## 1. 제출 전 점검 (모두 완료 후 제출)
- [ ] 새 빌드가 TestFlight에 올라왔고 실기기(가능하면 iPad 포함)에서 아래 시나리오를 확인했다.
- [ ] Ask AI에서 일반 질문에 정상 답변이 온다 (OpenAI 키/크레딧 확인 — 대체 안내문만 나오면 심사에서 불리).
- [ ] ASC 앱 설명·키워드·스크린샷에 "약물 계산기", "gtt", "점적 속도" 문구/화면이 없다 (스토어 문안은 `STORE_RELEASE_GUIDE.md` 참고).
- [ ] 스크린샷(특히 학습 탭)이 옛 계산기 화면이 아니다.
- [ ] App Privacy(데이터 수집 항목)에 AI 기능으로 제3자에게 전송되는 데이터가 반영되어 있다.
- [ ] 웹 개인정보처리방침(`https://www.weganda.kr/privacy`)이 앱 내 처리방침(2026-12-02 개정)과 같은 내용이다.

## 2. App Review Information > Notes (영문 붙여넣기)
```text
[Guideline 1.4.2]
The drug dosage calculator has been completely removed from this version.
The app no longer calculates drug doses, infusion rates (mL/hr) or drip rates (gtt/min).
The Study tab only contains an SI unit conversion table and general nursing study notes.
The Ask AI feature refuses requests to calculate drug doses or infusion rates on the server side.

[Guidelines 5.1.1(i) / 5.1.2(i)]
Before any personal data is sent to a third-party AI service, the app shows a per-feature consent screen
that names the data items, the recipients (OpenAI, Google Gemini) and the purpose. Nothing is sent without consent.
Consent can be withdrawn at any time.

How to see it:
1. Sign in with the demo account (Settings > provided in the review credentials).
2. Study tab > Ask AI (also the AI workstyle report / chat and the schedule photo import (OCR)): the consent screen appears the first time each feature is used.
3. My Page > "AI 데이터 전송 동의 관리" (AI data transfer consent management): per-feature switches. Turning a switch off withdraws consent immediately.
Privacy policy: https://www.weganda.kr/privacy (section on third-party AI processing).
```

## 3. Resolution Center 답변 (한국어 초안)
> 지적해 주신 두 가지를 모두 수정한 빌드를 제출합니다.
> 1. (1.4.2) 약물 용량·주입 속도 계산 기능을 앱과 서버에서 모두 제거했습니다. 학습 탭에는 SI 단위 환산표와 일반 학습 노트만 남아 있습니다.
> 2. (5.1.1(i), 5.1.2(i)) 제3자 AI(OpenAI, Google Gemini)로 데이터를 보내기 전에 기능별로 전송 항목·수신자·목적을 안내하고 사용자의 동의를 받습니다. 마이페이지에서 언제든 철회할 수 있으며, 개인정보처리방침에도 반영했습니다.
> 확인 방법은 App Review Information의 Notes에 적었습니다.

## 4. 참고
- 심사 계정(데모 계정)과 비밀번호는 ASC의 Sign-in information에 직접 입력한다. 이 저장소에는 적지 않는다.
- 빌드 번호는 Codemagic이 TestFlight 최신 번호 + 1로 자동 지정한다 (`app.json`의 `ios.buildNumber`는 쓰이지 않음).
