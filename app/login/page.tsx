"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { Field } from "@/components/field";
import { loginSchema, type LoginFieldErrors } from "@/lib/validation";

export default function LoginPage() {
  const router = useRouter();
  const [errors, setErrors] = useState<LoginFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const formData = new FormData(event.currentTarget);
    const parsed = loginSchema.safeParse({
      email: String(formData.get("email") ?? ""),
      password: String(formData.get("password") ?? ""),
    });
    if (!parsed.success) {
      setErrors(z.flattenError(parsed.error).fieldErrors);
      return;
    }
    setErrors({});

    setSubmitting(true);
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      if (res.ok) {
        router.push("/me");
        // 로그아웃 상태로 그려 둔 화면이 남지 않도록 서버 컴포넌트를 다시 불러온다.
        router.refresh();
        return;
      }

      const data = await res.json().catch(() => null);
      setErrors(data?.errors ?? {});
      setFormError(data?.message ?? "로그인 중 문제가 발생했습니다.");
    } catch {
      setFormError("서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="flex flex-1 items-center justify-center bg-zinc-50 px-4 py-16 dark:bg-black">
      <div className="w-full max-w-sm rounded-2xl bg-white p-8 shadow-sm ring-1 ring-black/5 dark:bg-zinc-900 dark:ring-white/10">
        <h1 className="text-2xl font-semibold text-zinc-900 dark:text-zinc-50">
          로그인
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          가입한 이메일과 비밀번호를 입력하세요.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          <Field
            label="이메일"
            name="email"
            type="email"
            autoComplete="email"
            errors={errors.email}
          />
          <Field
            label="비밀번호"
            name="password"
            type="password"
            autoComplete="current-password"
            errors={errors.password}
          />

          {formError && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {formError}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="h-11 w-full rounded-lg bg-zinc-900 font-medium text-white transition-colors hover:bg-zinc-700 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-zinc-50 dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {submitting ? "로그인 중..." : "로그인"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
          계정이 없으신가요?{" "}
          <Link href="/signup" className="underline underline-offset-4">
            회원가입
          </Link>
        </p>
      </div>
    </main>
  );
}
