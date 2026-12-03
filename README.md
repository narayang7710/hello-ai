# hello-ai

이메일과 비밀번호로 회원가입하고 로그인하는 Next.js 웹 앱입니다.

## 주요 기능

- **회원가입**: 이메일, 비밀번호, 이름(선택)으로 가입합니다. 비밀번호는 bcrypt로 해시해서 저장하고, 가입하면 바로 로그인됩니다.
- **로그인 / 로그아웃**: 세션 쿠키로 로그인 상태를 유지합니다. 세션은 7일 동안 유효합니다.
  - 쿠키에는 무작위 토큰을 담고, DB에는 그 토큰의 SHA-256 해시만 저장합니다.
- **로그인 시도 횟수 제한**: 15분 안에 로그인에 실패한 횟수를 셉니다.
  - 같은 이메일로 5번 틀리면 그 이메일은 잠시 로그인할 수 없습니다.
  - 같은 IP에서 20번 틀리면 그 IP는 잠시 로그인할 수 없습니다.
- **내 정보**: 로그인한 사용자의 정보를 `/me` 페이지에서 볼 수 있습니다.

## 기술 스택

| 구분 | 사용 기술 |
| --- | --- |
| 프레임워크 | Next.js 16 (App Router), React 19 |
| 언어 | TypeScript |
| 스타일 | Tailwind CSS 4 |
| 데이터베이스 | SQLite, Prisma ORM 7 (libSQL 어댑터) |
| 검증 / 보안 | zod, bcryptjs |

## 시작하기

### 1. 패키지 설치

```bash
npm install
```

설치가 끝나면 `prisma generate`가 자동으로 실행되어 `app/generated/prisma`에 Prisma Client가 만들어집니다.

### 2. 환경 변수 설정

프로젝트 루트에 `.env` 파일을 만들고 DB 경로를 적습니다.

```bash
DATABASE_URL="file:./dev.db"
```

### 3. 데이터베이스 만들기

```bash
npx prisma migrate dev
```

### 4. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000)을 열면 됩니다.

## 페이지와 API

| 경로 | 설명 |
| --- | --- |
| `/` | 홈 |
| `/signup` | 회원가입 |
| `/signup/success` | 가입 완료 |
| `/login` | 로그인 |
| `/me` | 내 정보 (로그인 필요) |
| `POST /api/signup` | 회원가입 API |
| `POST /api/login` | 로그인 API |

## 폴더 구조

```
app/
  actions/auth.ts      # 로그아웃 등 Server Action
  api/                 # 회원가입·로그인 API (Route Handler)
  login/ signup/ me/   # 화면
components/            # 공용 UI 컴포넌트
lib/
  prisma.ts            # Prisma Client
  session.ts           # 세션 생성·조회·삭제
  login-rate-limit.ts  # 로그인 시도 횟수 제한
  validation.ts        # 입력값 검증 (zod)
prisma/
  schema.prisma        # DB 스키마 (User, Session, LoginAttempt)
  migrations/          # 마이그레이션 기록
```

## 스크립트

| 명령 | 설명 |
| --- | --- |
| `npm run dev` | 개발 서버 실행 |
| `npm run build` | 프로덕션 빌드 |
| `npm run start` | 빌드한 앱 실행 |
| `npm run lint` | ESLint 검사 |
