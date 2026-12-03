import bcrypt from "bcryptjs";
import { z } from "zod";
import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
import { createSession } from "@/lib/session";
import { signupSchema } from "@/lib/validation";

const DUPLICATE_EMAIL = { email: ["이미 가입된 이메일입니다."] };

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

  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      {
        message: "입력값을 확인해 주세요.",
        errors: z.flattenError(parsed.error).fieldErrors,
      },
      { status: 400 },
    );
  }

  const { email, password, name } = parsed.data;

  const existing = await prisma.user.findUnique({
    where: { email },
    select: { id: true },
  });
  if (existing) {
    return Response.json(
      { message: "이미 가입된 이메일입니다.", errors: DUPLICATE_EMAIL },
      { status: 409 },
    );
  }

  const passwordHash = await bcrypt.hash(password, 12);

  let user: { id: string; email: string; name: string | null };
  try {
    user = await prisma.user.create({
      data: { email, passwordHash, name: name || null },
      // 비밀번호 해시는 절대 응답에 포함하지 않는다.
      select: { id: true, email: true, name: true },
    });
  } catch (error) {
    // 위 중복 확인과 생성 사이에 같은 이메일로 동시에 가입한 경우
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    ) {
      return Response.json(
        { message: "이미 가입된 이메일입니다.", errors: DUPLICATE_EMAIL },
        { status: 409 },
      );
    }
    throw error;
  }

  // 가입하면 바로 로그인된 상태로 만든다.
  // 세션 생성에 실패해도 계정은 이미 만들어졌으므로 가입 자체는 성공으로 응답하고,
  // 클라이언트가 로그인 페이지로 안내하도록 loggedIn: false를 돌려준다.
  let loggedIn = true;
  try {
    await createSession(user.id);
  } catch (error) {
    console.error("가입 후 자동 로그인 실패", error);
    loggedIn = false;
  }

  return Response.json({ ...user, loggedIn }, { status: 201 });
}
