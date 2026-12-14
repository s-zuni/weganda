# 📱 우간다 (Weganda) 스토어 심사 및 출시 마스터 가이드 (App Store & Google Play)

> **최종 갱신일**: 2026-12-14  
> **공식 서비스 도메인**: `https://www.weganda.kr`  
> **앱 번들 ID / 패키지 이름 / SKU**: `com.weganda.app`

---

## 1. Apple App Store Connect 제출 메타데이터

| 항목 | 입력 내용 | 비고 |
|---|---|---|
| **앱 이름 (30자 이내)** | 우간다 - 간호사 교대근무 캘린더 | 검색 최적화(ASO) 반영 |
| **부제 (30자 이내)** | 3교대 근무표, AI 운세, 익명 커뮤니티 | 핵심 3대 기능 요약 |
| **번들 ID (Bundle ID)** | `com.weganda.app` | Developer Portal App ID와 일치 |
| **SKU** | `com.weganda.app` | App Store Connect 고유 식별자 |
| **기본 카테고리** | 건강 및 피트니스 (Health & Fitness) | 필수 |
| **2차 카테고리** | 의학 (Medical) | 선택 권장 |
| **가격** | 무료 (Free) | 인앱 정기구독 포함 |
| **연령 등급** | 12+ (의학 정보, 사주 운세, UGC 익명 커뮤니티 포함) | 설문 진행 |
| **지원 URL (Support)** | `https://www.weganda.kr/support` | 필수 |
| **마케팅 URL (Marketing)** | `https://www.weganda.kr` | 선택 권장 |
| **개인정보 처리방침 URL** | `https://www.weganda.kr/privacy` | 필수 |
| **표준 이용약관(EULA) URL** | `https://www.weganda.kr/terms` | 필수 |
| **멤버십 이용약관 URL** | `https://www.weganda.kr/membership` | Paywall 및 인앱결제 필수 |
| **커뮤니티 이용약관 URL** | `https://www.weganda.kr/community` | Apple 1.2 UGC 정책 필수 |

### 검색 키워드 (Keywords - 100자 이내, 쉼표 구분)
```text
간호사,교대근무,3교대,근무표,듀티,병원,캘린더,사주,운세,간호학,간호공부,커뮤니티,나이트근무
```

### 프로모션 텍스트 (Promotional Text - 170자 이내, 심사 없이 수정 가능)
```text
3교대 근무표부터 동료와 스케줄 맞추기, 근무 분석, 간호 학습, 익명 커뮤니티까지. 간호사 선생님을 위한 모든 것을 우간다 한 곳에서 만나 보세요.
```

### 앱 상세 설명 (Description)
```text
바쁜 3교대 간호사 선생님의 일상을 가볍게 만들어 주는 간호사 전용 라이프 플랫폼, 우간다(Weganda)

[주요 기능]
1. 한눈에 보는 3교대 근무표
- D, E, N, Off를 터치 몇 번으로 입력하는 교대근무 캘린더
- 근무표 사진을 찍어 올리면 자동으로 입력(AI 인식)
- 스마트폰 기본 캘린더와 동기화

2. 동료와 함께 맞추는 스케줄
- 친구 캘린더로 서로의 근무표를 확인하고 겹치는 휴일(Off) 찾기
- 무제한 단체 톡방에서 구성원 스케줄을 한눈에 비교
- AI 모임 날짜 추천으로 모두가 가능한 날 찾기

3. 근무 분석 리포트
- 이번 달 주간·저녁·야간·휴무 횟수 요약
- 연속 야간과 휴식 간격을 분석한 워라밸 & 휴식 밸런스
- 야간·휴일 가산이 반영된 월급 & 수당 예측기 (weganda+)
- 내 듀티 흐름에 맞춘 AI 워크스타일 & 컨디션 리포트

4. 간호 학습 노트 & 학습 AI
- SI 기본 단위 환산표
- K-ACLS, 수혈 간호 5R, ABGA 판독, SBAR 의사소통 등 임상 학습 가이드
- 궁금한 간호 이론과 술기를 물어보는 간호 학습 AI

5. 간호사 전용 익명 커뮤니티
- 전국 간호사 선생님들과 나누는 고민 상담, 채용·취업 정보, 임상 질문
- 신고·차단 기능과 커뮤니티 이용 원칙으로 안전하게 운영

6. 맞춤 운세
- 오늘의 듀티와 사주를 결합한 운세와 컨디션 팁

[AI 기능 이용 안내]
- 간호 학습 AI, 운세·사주 상담, AI 워크스타일 리포트, 근무표 사진 인식은 이용자가 입력한 내용을 외부 AI 서비스(OpenAI, Google)로 전송해 처리합니다.
- 각 기능을 처음 사용할 때 전송되는 정보, 받는 곳, 사용 목적을 안내하고 동의를 받습니다. 동의하지 않아도 다른 기능은 그대로 이용할 수 있습니다.
- 동의는 마이페이지 > AI 데이터 전송 동의 관리에서 언제든 철회할 수 있습니다.

[의료 정보 안내]
학습 콘텐츠와 AI 답변은 학습 참고용이며 의료진의 판단과 처방, 병원의 지침을 대신하지 않습니다. 환자의 약물 용량·처방 결정에는 사용할 수 없습니다.

[weganda+ 구독 안내]
- 기본 기능은 무료이며, weganda+ 구독 시 앱 테마 컬러, 월급·수당 예측기, 스마트 듀티 건강 & 번아웃 분석, 운세 추가 이용 등을 사용할 수 있습니다.
- 구독은 월 단위 자동 갱신 상품이며, 첫 구독 시 1개월 무료 체험이 제공될 수 있습니다.
- 결제는 구매 확인 시 Apple 계정으로 청구되고, 현재 구독 기간이 끝나기 최소 24시간 전에 해지하지 않으면 자동으로 갱신됩니다.
- 구독 관리와 해지는 기기의 설정 > Apple 계정 > 구독에서 할 수 있습니다.
- 이용약관: https://www.weganda.kr/terms
- 개인정보 처리방침: https://www.weganda.kr/privacy
```

### 이번 버전의 새로운 기능 (What's New)
```text
- 간호 학습 탭을 SI 단위 환산표와 학습 노트 중심으로 정리했어요.
- AI 기능을 쓰기 전에 보내는 정보와 받는 곳을 기능별로 확인하고 동의할 수 있어요. 마이페이지에서 언제든 철회할 수 있어요.
- 안정성을 개선했어요.
```

### 스크린샷 (iPhone)
`store-assets/app-store-screenshots/` (저장소에는 포함하지 않음 — 이미지 제외 규칙)
- `1284x2778/` : 6.5" 슬롯용 (ASC 필수 크기 충족)
- `1179x2556/` : 디자인 원본 크기
| 순서 | 헤드라인 | 화면 |
|---|---|---|
| 1 | 우간다, No.1 간호사 플랫폼 | 홈 캘린더 |
| 2 | 깔끔한 스케줄 정리 | 홈 캘린더 |
| 3 | 무제한 친구 단톡방과 AI 모임날짜 분석 | 친구 / 단톡방 |
| 4 | 간호 AI와 학습 노트, | 학습 탭 (약물 계산 화면 제거본) |
| 5 | 그리고 근무 분석과 | 근무 분석 리포트 |
| 6 | 커뮤니티까지 사용할 수 있어요! | 커뮤니티 |

### 인앱 구입(IAP) 구독 상품 설정
- **구독 그룹 이름**: `weganda+ 멤버십`
- **참조 이름**: `우간다+ 월간 멤버십 (얼리버드)`
- **제품 ID (Product ID)**: `com.weganda.app.sub.monthly.earlybird.pl`
- **구독 기간**: 1개월
- **무료 체험**: 1개월 (30일 무료 체험 프로모션 적용)
- **심사 제출용 스크린샷**: 마이페이지 또는 멤버십 결제(Paywall) 화면 캡처본 업로드

### 심사 메모 (App Review Notes - 심사관 전달용)
```text
Dear Apple App Review Team,

Thank you for reviewing Weganda!

1. Review account:
- Please sign in with the demo account entered in the "Sign-in information" field of this submission.
- A Korean phone number is not required.

2. In-App Purchase (StoreKit):
- We offer an auto-renewable monthly membership ("weganda+").
- Product ID: com.weganda.app.sub.monthly.earlybird.pl
- Terms of Use and Privacy Policy links are clearly displayed on all paywalls, settings, and login screens:
  - Terms of Use (EULA): https://www.weganda.kr/terms
  - Membership Terms: https://www.weganda.kr/membership
  - Privacy Policy: https://www.weganda.kr/privacy

3. User Privacy & Permissions:
- Calendar: Requested only when the user explicitly taps "스마트폰 캘린더 동기화".
- Contacts: Requested only when the user chooses to find colleagues via device contacts (manual contact selection only; contacts are not harvested).
- Photo/Camera: Requested when attaching duty schedules or license verification documents.

4. UGC Moderation (Guideline 1.2):
- All community posts and comments have instant Report and Block mechanisms. Blocked users' content is immediately hidden.
```

---

## 2. Google Play Console 제출 메타데이터

| 항목 | 입력 내용 |
|---|---|
| **앱 이름 (30자)** | 우간다 - 간호사 교대근무 캘린더 |
| **간단한 설명 (80자)** | 3교대 간호사를 위한 스마트 근무표, 맞춤 운세, 익명 커뮤니티 플랫폼 |
| **패키지 이름** | `com.weganda.app` |
| **기본 카테고리** | 건강/운동 (Health & Fitness) |
| **웹사이트** | `https://www.weganda.kr` |
| **개인정보처리방침 URL** | `https://www.weganda.kr/privacy` |
| **이메일** | `buiszuni@gmail.com` |

### Google Play 데이터 보안 (Data Safety) 답변 요약
- **연락처(Contacts)**:
  - 수집 여부: 예 (사용자 동의 시)
  - 목적: 앱 기능 (동료 간호사 찾기 및 친구 추가)
  - 공유 여부: 제3자 공유 없음, 서버 무단 수집 없음 (단말 내 검색 후 사용자가 직접 선택한 친구만 매칭)
- **사진 및 동영상(Photos/Videos)**:
  - 수집 목적: 커뮤니티 게시글 사진 첨부 및 면허 증빙 서류 업로드
- **캘린더(Calendar)**:
  - 수집 목적: 단말 기본 캘린더에 교대근무 스케줄 양방향 동기화

---

## 3. 디바이스 권한(Permissions) 총람 (`app.json` 기준)

| 구분 | iOS (`infoPlist`) | Android (`permissions`) | 안내 문구 (스토어 표시) |
|---|---|---|---|
| **캘린더** | `NSCalendarsUsageDescription`<br>`NSRemindersUsageDescription` | `READ_CALENDAR`<br>`WRITE_CALENDAR` | 근무표를 스마트폰 기본 캘린더에 동기화하기 위해 캘린더 접근 권한이 필요합니다. |
| **연락처** | `NSContactsUsageDescription` | `READ_CONTACTS` | 동료 간호사를 찾아 근무표를 공유하고 친구로 추가하기 위해 연락처 접근 권한이 필요합니다. |
| **사진 라이브러리** | `NSPhotoLibraryUsageDescription` | `READ_EXTERNAL_STORAGE` | 근무표 이미지를 업로드하거나 커뮤니티 게시글에 사진을 첨부하기 위해 사진 접근 권한이 필요합니다. |
| **카메라** | `NSCameraUsageDescription` | `CAMERA` | 근무표를 직접 촬영하여 OCR로 자동 입력하기 위해 카메라 접근 권한이 필요합니다. |
| **푸시 알림** | 기본 알림 권한 프롬프트 | `POST_NOTIFICATIONS` | 출근 1시간 전 근무 리마인더 및 교환 요청 알림을 받기 위함입니다. |

---

## 4. 빌드 및 배포 실행 가이드

### A. iOS: Codemagic CI/CD + App Store Connect API 자동화 (Mac 불필요)

1. **App Store Connect API Key 준비**:
   - [App Store Connect API 키 관리](https://appstoreconnect.apple.com/access/api)에서 키 생성 (`관리자` 또는 `앱 관리자` 권한).
   - 발급 정보 3가지: **Issuer ID**, **Key ID**, **비공개 키(.p8 파일)**.
2. **Apple Developer Capabilities 확인**:
   - [Apple Developer Identifiers](https://developer.apple.com/account/resources/identifiers/list) → `com.weganda.app` 선택.
   - `In-App Purchase` 및 `Sign In with Apple`이 활성화되어 있는지 확인.
3. **Codemagic 설정**:
   - [Codemagic](https://codemagic.io) 접속 → Team Settings → **Integrations** → **Apple Developer Portal** 선택.
   - Issuer ID, Key ID, `.p8` 파일 등록.
4. **빌드 실행**:
   - 레포지토리에 커밋 후 푸시하면 [codemagic.yaml](file:///c:/Users/zxzx7/Desktop/weganda/codemagic.yaml)의 `ios-app-store` 워크플로우에 의해 자동으로 빌드되고 **TestFlight / App Store Connect에 업로드**됩니다.

---

### B. Android: Windows 로컬 Android Studio를 통한 AAB 빌드

1. **Android 네이티브 프로젝트 생성**:
   ```bash
   npx expo prebuild --platform android --clean
   ```
2. **Release Keystore 생성** (최초 1회):
   ```bash
   keytool -genkeypair -v -keystore my-release-key.keystore -alias my-key-alias -keyalg RSA -keysize 2048 -validity 10000
   ```
3. **Android Studio에서 서명된 번들 생성**:
   - Android Studio 실행 → `c:\Users\zxzx7\Desktop\weganda\android` 폴더 열기.
   - **Build** → **Generate Signed Bundle / APK...** → **Android App Bundle (.aab)** 선택.
   - 위 Keystore와 비밀번호 입력 후 `release` 빌드 생성.
   - 생성된 `android/app/release/app-release.aab`를 Google Play Console에 업로드.
