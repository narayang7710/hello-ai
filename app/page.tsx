import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-6 bg-zinc-50 px-4 py-16 text-center dark:bg-black">
      <h1 className="text-3xl font-semibold text-zinc-900 dark:text-zinc-50">
        hello-ai
      </h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        계정을 만들고 시작해 보세요.
      </p>
      <Link
        href="/signup"
        className="inline-flex h-11 items-center justify-center rounded-lg bg-zinc-900 px-6 font-medium text-white hover:bg-zinc-700 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        회원가입
      </Link>
    </main>
  );
}
