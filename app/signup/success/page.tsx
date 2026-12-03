import Link from "next/link";

export default function SignupSuccessPage() {
  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-16 dark:bg-black">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 text-center shadow-sm ring-1 ring-black/5 dark:bg-zinc-900 dark:ring-white/10">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          가입 완료
        </h1>
        <p className="mt-2 text-zinc-600 dark:text-zinc-400">
          회원가입이 완료되어 로그인되었습니다. 환영합니다!
        </p>
        <Link
          href="/me"
          className="mt-6 inline-flex h-11 items-center justify-center rounded-lg bg-zinc-900 px-6 font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          내 정보 보기
        </Link>
      </div>
    </main>
  );
}
