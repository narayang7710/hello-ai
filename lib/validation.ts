import { z } from "zod";

// 서버(API)와 클라이언트(가입 폼)가 함께 쓰는 회원가입 입력 규칙
export const signupSchema = z.object({
  email: z
    .string({ error: "이메일을 입력해 주세요." })
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "올바른 이메일 형식이 아닙니다." })),
  password: z
    .string({ error: "비밀번호를 입력해 주세요." })
    .min(8, { error: "비밀번호는 8자 이상이어야 합니다." })
    // bcrypt는 72바이트까지만 해싱에 반영하므로 그 이상은 받지 않는다.
    .max(72, { error: "비밀번호는 72자 이하여야 합니다." })
    .regex(/[A-Za-z]/, { error: "비밀번호에 영문자를 포함해 주세요." })
    .regex(/[0-9]/, { error: "비밀번호에 숫자를 포함해 주세요." }),
  name: z
    .string()
    .trim()
    .max(50, { error: "이름은 50자 이하여야 합니다." })
    .optional(),
});

export type SignupInput = z.infer<typeof signupSchema>;

export type SignupFieldErrors = Partial<Record<keyof SignupInput, string[]>>;

// 로그인은 형식만 확인한다. 비밀번호 규칙은 가입 시에만 적용한다.
export const loginSchema = z.object({
  email: z
    .string({ error: "이메일을 입력해 주세요." })
    .trim()
    .toLowerCase()
    .pipe(z.email({ error: "올바른 이메일 형식이 아닙니다." })),
  password: z
    .string({ error: "비밀번호를 입력해 주세요." })
    .min(1, { error: "비밀번호를 입력해 주세요." })
    .max(72, { error: "이메일 또는 비밀번호가 올바르지 않습니다." }),
});

export type LoginInput = z.infer<typeof loginSchema>;

export type LoginFieldErrors = Partial<Record<keyof LoginInput, string[]>>;
