import { redirect } from "next/navigation";
import { Suspense } from "react";
import { logout } from "@/app/actions/auth";
import { getCurrentUser } from "@/lib/session";

export default function MePage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-16 dark:bg-black">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm ring-1 ring-black/5 dark:bg-zinc-900 dark:ring-white/10">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          내 정보
        </h1>
        {/* 세션은 요청마다 읽어야 하므로 이 부분만 Suspense 안에서 스트리밍한다. */}
        <Suspense
          fallback={
            <p className="mt-6 text-sm text-zinc-500 dark:text-zinc-400">
              불러오는 중...
            </p>
          }
        >
          <Profile />
        </Suspense>
      </div>
    </main>
  );
}

async function Profile() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  return (
    <>
      <dl className="mt-6 space-y-3 text-sm">
        <div>
          <dt className="text-zinc-500 dark:text-zinc-400">이메일</dt>
          <dd className="font-medium text-zinc-900 dark:text-zinc-50">
            {user.email}
          </dd>
        </div>
        <div>
          <dt className="text-zinc-500 dark:text-zinc-400">이름</dt>
          <dd className="font-medium text-zinc-900 dark:text-zinc-50">
            {user.name ?? "(입력하지 않음)"}
          </dd>
        </div>
      </dl>
      <form action={logout} className="mt-6">
        <button
          type="submit"
          className="h-11 w-full rounded-lg border border-zinc-300 font-medium text-zinc-900 transition-colors hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-50 dark:hover:bg-zinc-800"
        >
          로그아웃
        </button>
      </form>
    </>
  );
}
