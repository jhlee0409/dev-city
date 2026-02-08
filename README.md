# Dev-City 🏙️

GitHub 저장소 데이터를 기반으로 3D 아이소메트릭 도시를 생성하는 Next.js 프로젝트입니다.

## 🌟 주요 기능

- **GitHub 저장소 기반 도시 생성**: 저장소의 star 수, 언어, 활동 수준에 따라 건물과 테마를 자동 생성
- **아이소메트릭 렌더링**: PixiJS 8을 사용한 고성능 2.5D 시각화
- **실시간 동기화**: Firestore를 통한 실시간 데이터 업데이트
- **다양한 도로 패턴**: 9가지 프로시저럴 도로 레이아웃 (그리드, 방사형, 유기적 등)
- **성능 최적화**: 객체 풀링, 메모이제이션, 배치 렌더링

## 🏗️ 기술 스택

### Frontend
- **Framework**: Next.js 16 (App Router)
- **언어**: TypeScript (Strict Mode)
- **렌더링**: PixiJS 8 (WebGL)
- **스타일링**: Tailwind CSS 4
- **상태 관리**: Zustand

### Backend & Services
- **데이터베이스**: Firebase Firestore
- **인증**: Firebase Auth (GitHub OAuth)
- **스토리지**: Firebase Storage
- **API**: GitHub GraphQL API, Octokit REST API
- **AI**: Anthropic Claude API (내러티브 생성)

## 📁 프로젝트 구조

```
dev-city/
├── src/
│   ├── app/              # Next.js App Router 페이지
│   ├── components/       # React 컴포넌트
│   │   ├── city/        # 도시 렌더링 관련
│   │   └── ui/          # UI 컴포넌트
│   ├── hooks/           # React 커스텀 훅
│   ├── lib/
│   │   ├── city/        # 도시 생성 로직
│   │   ├── firebase/    # Firebase 설정 및 유틸
│   │   └── github/      # GitHub API 클라이언트
│   └── styles/          # 전역 스타일
├── public/
│   └── assets/          # 타일 및 건물 에셋
└── functions/           # Firebase Cloud Functions
```

## 🚀 시작하기

### 1. 환경 변수 설정

`.env.example`을 `.env.local`로 복사하고 실제 값을 입력합니다:

```bash
cp .env.example .env.local
```

필요한 환경 변수:
- `NEXT_PUBLIC_FIREBASE_*`: Firebase 프로젝트 설정
- `FIREBASE_ADMIN_*`: Firebase Admin SDK 인증 정보
- `GITHUB_PAT`: GitHub Personal Access Token
- `ANTHROPIC_API_KEY`: Claude AI API 키

### 2. 의존성 설치

```bash
npm install
# or
yarn install
```

### 3. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 엽니다.

### 4. 빌드

```bash
npm run build
npm run start
```

## 🎮 사용법

1. GitHub 계정으로 로그인
2. "Sync" 버튼을 클릭하여 저장소 데이터 동기화
3. 자동으로 생성된 도시를 탐색
4. (선택) "Generate Assets" 버튼으로 커스텀 픽셀 아트 에셋 생성

## 🏛️ 아키텍처

### 도시 생성 파이프라인

```
GitHub API → Normalizer → Metrics Mapper → District Generator → Meta Grid → Firestore
                                                                              ↓
                                                                        Narrative AI
```

1. **데이터 수집**: GitHub API에서 저장소 정보 가져오기
2. **정규화**: 원시 데이터를 표준 형식으로 변환
3. **메트릭 매핑**: 저장소 통계를 도시 속성으로 매핑
4. **구역 생성**: 15x15 타일 그리드로 각 저장소를 구역으로 변환
5. **메타 그리드**: 구역들을 배치하고 도로로 연결
6. **내러티브**: AI가 도시 스토리 생성

### 렌더링 최적화

- **객체 풀링**: 스프라이트 재사용으로 GC 압력 감소
- **메모이제이션**: 텍스처 생성 결과 캐싱
- **지연 로딩**: 필요할 때만 리소스 로드
- **배치 렌더링**: 단일 패스로 상태 변경 최소화

## 🔧 주요 모듈

### City Generation (`src/lib/city/`)
- `district-generator.ts`: 15x15 구역 및 9가지 도로 패턴 생성
- `meta-grid.ts`: 구역 배치 및 공간 레이아웃
- `metrics-mapper.ts`: 저장소 → 도시 속성 변환
- `road-connector.ts`: 구역 간 도로 연결
- `narrative.ts`: AI 기반 스토리 생성

### Rendering (`src/components/city/`)
- `IsometricRenderer.ts`: PixiJS 기반 렌더링 엔진
- `ViewportManager.ts`: 카메라 및 뷰포트 제어
- `CityCanvas.tsx`: React 통합 레이어

## 📊 타입 시스템

TypeScript Strict Mode를 사용하며, readonly 전략을 적용합니다:
- **경계에서 불변**: 외부 인터페이스는 readonly
- **생성 시 가변**: 내부 생성 로직에서는 mutable

타입 가드를 제공하여 런타임 검증:
```typescript
isTileType(value: unknown): value is TileType
isActivityLevel(value: unknown): value is ActivityLevel
```

## 🎨 도로 패턴

9가지 프로시저럴 패턴:
1. **Grid**: 정규 그리드
2. **Radial**: 중심에서 방사
3. **Diagonal**: 대각선 크로스
4. **Organic**: 자연스러운 곡선
5. **Spiral**: 나선형
6. **Campus**: 캠퍼스 스타일
7. **Hybrid**: 그리드 + 대각선
8. **Arterial**: 간선도로 중심
9. **Minimal**: 최소 연결

## 🤝 기여하기

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 라이선스

MIT License

## 🙏 감사

- [PixiJS](https://pixijs.com/) - 렌더링 엔진
- [Firebase](https://firebase.google.com/) - 백엔드 서비스
- [Anthropic](https://www.anthropic.com/) - AI 내러티브 생성
- [Vercel](https://vercel.com/) - 호스팅 플랫폼

---

**Made with ❤️ by jhlee0409**
