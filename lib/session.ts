import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";

const COOKIE_NAME = "session";
const SESSION_DURATION_MS = 1000 * 60 * 60 * 24 * 7; // 7일

// 쿠키에 담긴 원본 토큰을 DB에 저장하는 세션 ID로 바꾼다.
function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

/** 새 세션을 만들고 세션 쿠키를 설정한다. Route Handler나 Server Action에서만 호출할 수 있다. */
export async function createSession(userId: string) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DURATION_MS);

  await prisma.session.create({
    data: { id: hashToken(token), userId, expiresAt },
  });

  const cookieStore = await cookies();
  cookieStore.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export type CurrentUser = { id: string; email: string; name: string | null };

/** 현재 요청의 로그인 사용자를 돌려준다. 로그인하지 않았거나 세션이 만료됐으면 null. */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const token = (await cookies()).get(COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await prisma.session.findUnique({
    where: { id: hashToken(token) },
    select: {
      id: true,
      expiresAt: true,
      // 비밀번호 해시는 가져오지 않는다.
      user: { select: { id: true, email: true, name: true } },
    },
  });
  if (!session) return null;

  // 만료 여부는 현재 시각에 달려 있으므로, 미리 렌더링하지 않고 요청 시점에 판단한다.
  await io();
  if (session.expiresAt.getTime() <= Date.now()) {
    await prisma.session.deleteMany({ where: { id: session.id } });
    return null;
  }

  return session.user;
}

/** 현재 세션을 DB와 쿠키에서 모두 지운다. Route Handler나 Server Action에서만 호출할 수 있다. */
export async function deleteSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  if (token) {
    await prisma.session.deleteMany({ where: { id: hashToken(token) } });
  }
  cookieStore.delete(COOKIE_NAME);
}
