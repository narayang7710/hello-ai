import bcrypt from "bcryptjs";
import { z } from "zod";
import {
  clearEmailFailures,
  getClientIp,
  getRetryAfterSeconds,
  loginLimitKeys,
  recordLoginFailure,
} from "@/lib/login-rate-limit";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/session";
import { loginSchema } from "@/lib/validation";

// 없는 이메일과 틀린 비밀번호를 같은 메시지로 응답해, 가입 여부를 알아낼 수 없게 한다.
const INVALID_CREDENTIALS = "이메일 또는 비밀번호가 올바르지 않습니다.";

// 없는 이메일일 때도 bcrypt 비교를 한 번 수행해 응답 시간으로 가입 여부가 드러나지 않게 한다.
let dummyHash: Promise<string> | undefined;
function getDummyHash() {
  dummyHash ??= bcrypt.hash("dummy-password-for-timing", 12);
  return dummyHash;
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { message: "요청 형식이 올바르지 않습니다." },
      { status: 400 },
    );
  }

  const parsed = loginSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        message: "입력값을 확인해 주세요.",
        errors: z.flattenError(parsed.error).fieldErrors,
      },
      { status: 400 },
    );
  }

  const { email, password } = parsed.data;

  // 비밀번호 비교(bcrypt)보다 먼저 확인해, 막힌 요청에는 계산 비용도 쓰지 않는다.
  // 가입 여부와 상관없이 같은 기준으로 막으므로 이 응답으로 가입 여부를 알 수는 없다.
  const limitKeys = loginLimitKeys(email, getClientIp(request));
  const retryAfter = await getRetryAfterSeconds(limitKeys);
  if (retryAfter !== null) {
    const minutes = Math.ceil(retryAfter / 60);
    return Response.json(
      {
        message: `로그인 시도가 너무 많습니다. ${minutes}분 후에 다시 시도해 주세요.`,
      },
      { status: 429, headers: { "Retry-After": String(retryAfter) } },
    );
  }

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, name: true, passwordHash: true },
  });

  const passwordOk = await bcrypt.compare(
    password,
    user?.passwordHash ?? (await getDummyHash()),
  );
  if (!user || !passwordOk) {
    await recordLoginFailure(limitKeys);
    return Response.json({ message: INVALID_CREDENTIALS }, { status: 401 });
  }

  await clearEmailFailures(email);
  await createSession(user.id);

  return Response.json(
    { id: user.id, email: user.email, name: user.name },
    { status: 200 },
  );
}
