"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { z } from "zod";
import { signupSchema, type SignupFieldErrors } from "@/lib/validation";

type FieldErrors = SignupFieldErrors & { passwordConfirm?: string[] };

export default function SignupPage() {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const formData = new FormData(event.currentTarget);
    const input = {
      email: String(formData.get("email") ?? ""),
      name: String(formData.get("name") ?? ""),
      password: String(formData.get("password") ?? ""),
    };
    const passwordConfirm = String(formData.get("passwordConfirm") ?? "");

    // 서버와 같은 규칙으로 먼저 검사해서 불필요한 요청을 줄인다.
    const parsed = signupSchema.safeParse(input);
    const nextErrors: FieldErrors = parsed.success
      ? {}
      : z.flattenError(parsed.error).fieldErrors;
    if (input.password !== passwordConfirm) {
      nextErrors.passwordConfirm = ["비밀번호가 일치하지 않습니다."];
    }
    setErrors(nextErrors);
    if (!parsed.success || nextErrors.passwordConfirm) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });

      if (res.ok) {
        router.push("/signup/success");
        return;
      }

      const data = await res.json().catch(() => null);
      setErrors(data?.errors ?? {});
      setFormError(data?.message ?? "가입 중 문제가 발생했습니다.");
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
          회원가입
        </h1>
        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
          이메일과 비밀번호로 계정을 만드세요.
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
            label="이름 (선택)"
            name="name"
            autoComplete="name"
            errors={errors.name}
          />
          <Field
            label="비밀번호"
            name="password"
            type="password"
            autoComplete="new-password"
            hint="8자 이상, 영문과 숫자를 포함해 주세요."
            errors={errors.password}
          />
          <Field
            label="비밀번호 확인"
            name="passwordConfirm"
            type="password"
            autoComplete="new-password"
            errors={errors.passwordConfirm}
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
            {submitting ? "가입 중..." : "가입하기"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
          <Link href="/" className="underline underline-offset-4">
            홈으로
          </Link>
        </p>
      </div>
    </main>
  );
}

type FieldProps = {
  label: string;
  name: string;
  type?: string;
  autoComplete?: string;
  hint?: string;
  errors?: string[];
};

function Field({ label, name, type = "text", autoComplete, hint, errors }: FieldProps) {
  const error = errors?.[0];
  const describedBy = error ? `${name}-error` : hint ? `${name}-hint` : undefined;

  return (
    <div>
      <label
        htmlFor={name}
        className="block text-sm font-medium text-zinc-700 dark:text-zinc-300"
      >
        {label}
      </label>
      <input
        id={name}
        name={name}
        type={type}
        autoComplete={autoComplete}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="mt-1 h-11 w-full rounded-lg border border-zinc-300 bg-white px-3 text-zinc-900 outline-none focus:border-zinc-900 focus:ring-2 focus:ring-zinc-900/10 aria-[invalid=true]:border-red-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-50 dark:focus:border-zinc-300"
      />
      {error ? (
        <p id={`${name}-error`} className="mt-1 text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${name}-hint`} className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            {hint}
          </p>
        )
      )}
    </div>
  );
}
