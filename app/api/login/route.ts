import bcrypt from "bcryptjs";
import { z } from "zod";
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

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, email: true, name: true, passwordHash: true },
  });

  const passwordOk = await bcrypt.compare(
    password,
    user?.passwordHash ?? (await getDummyHash()),
  );
  if (!user || !passwordOk) {
    return Response.json({ message: INVALID_CREDENTIALS }, { status: 401 });
  }

  await createSession(user.id);

  return Response.json(
    { id: user.id, email: user.email, name: user.name },
    { status: 200 },
  );
}
