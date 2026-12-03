import Link from "next/link";
import { Suspense } from "react";
import { getCurrentUser } from "@/lib/session";

const primaryButton =
  "inline-flex h-11 items-center justify-center rounded-lg bg-zinc-900 px-6 font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200";
const secondaryButton =
  "inline-flex h-11 items-center justify-center rounded-lg border border-zinc-300 px-6 font-medium text-zinc-900 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-900";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 bg-zinc-50 px-4 py-16 text-center dark:bg-black">
      <h1 className="text-3xl font-semibold text-zinc-900 dark:text-zinc-50">
        hello-ai
      </h1>
      {/* 로그인 상태는 요청마다 달라지므로 이 부분만 스트리밍한다. */}
      <Suspense fallback={<div className="h-[4.75rem]" aria-hidden />}>
        <AuthStatus />
      </Suspense>
    </main>
  );
}

async function AuthStatus() {
  const user = await getCurrentUser();

  if (user) {
    return (
      <>
        <p className="text-zinc-600 dark:text-zinc-400">
          {user.name ?? user.email}님, 환영합니다.
        </p>
        <Link href="/me" className={primaryButton}>
          내 정보
        </Link>
      </>
    );
  }

  return (
    <>
      <p className="text-zinc-600 dark:text-zinc-400">
        계정을 만들고 시작해 보세요.
      </p>
      <div className="flex gap-3">
        <Link href="/signup" className={primaryButton}>
          회원가입
        </Link>
        <Link href="/login" className={secondaryButton}>
          로그인
        </Link>
      </div>
    </>
  );
}
