import bcrypt from "bcryptjs";
import { z } from "zod";
import { Prisma } from "@/app/generated/prisma/client";
import { prisma } from "@/lib/prisma";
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

  try {
    const user = await prisma.user.create({
      data: { email, passwordHash, name: name || null },
      // 비밀번호 해시는 절대 응답에 포함하지 않는다.
      select: { id: true, email: true, name: true },
    });
    return Response.json(user, { status: 201 });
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
}
