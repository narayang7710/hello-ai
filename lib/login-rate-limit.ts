import "server-only";
import { createHash } from "node:crypto";
import { prisma } from "@/lib/prisma";

// 15분 동안 실패 횟수를 센다.
const WINDOW_MS = 15 * 60 * 1000;

// 같은 이메일로 5번 틀리면 그 이메일은 잠시 막는다.
// 공격자가 IP를 바꿔도 한 계정의 비밀번호를 계속 맞혀 볼 수 없게 하는 핵심 제한이다.
const EMAIL_LIMIT = 5;
// 한 IP에서 여러 이메일을 번갈아 시도하는 것도 막는다.
// x-forwarded-for는 앞단 프록시가 덮어써 줄 때만 믿을 수 있으므로 보조 수단으로 쓴다.
const IP_LIMIT = 20;

type LimitKey = { key: string; limit: number };

function hashKey(raw: string) {
  return createHash("sha256").update(raw).digest("hex");
}

/** 요청한 클라이언트의 IP. 앞단 프록시가 붙인 x-forwarded-for의 첫 값을 쓴다. */
export function getClientIp(request: Request) {
  const forwarded = request.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim() || request.headers.get("x-real-ip");
  return ip || "unknown";
}

export function loginLimitKeys(email: string, ip: string): LimitKey[] {
  return [
    { key: hashKey(`email:${email}`), limit: EMAIL_LIMIT },
    { key: hashKey(`ip:${ip}`), limit: IP_LIMIT },
  ];
}

/**
 * 제한에 걸렸으면 다시 시도할 수 있을 때까지 남은 초를, 아니면 null을 돌려준다.
 */
export async function getRetryAfterSeconds(keys: LimitKey[]) {
  const now = Date.now();
  const since = new Date(now - WINDOW_MS);
  let retryAfterMs = 0;

  for (const { key, limit } of keys) {
    const count = await prisma.loginAttempt.count({
      where: { key, createdAt: { gte: since } },
    });
    if (count < limit) continue;

    // 오래된 실패부터 기간 밖으로 빠져나가므로, 횟수가 limit 아래로 내려가는
    // 시점(= count - limit 번째로 오래된 실패가 만료되는 시점)까지 기다리면 된다.
    const unblocking = await prisma.loginAttempt.findFirst({
      where: { key, createdAt: { gte: since } },
      orderBy: { createdAt: "asc" },
      skip: count - limit,
      select: { createdAt: true },
    });
    const until = (unblocking?.createdAt.getTime() ?? now) + WINDOW_MS;
    retryAfterMs = Math.max(retryAfterMs, until - now);
  }

  return retryAfterMs > 0 ? Math.ceil(retryAfterMs / 1000) : null;
}

/** 로그인 실패를 기록하고, 기간이 지난 기록은 정리한다. */
export async function recordLoginFailure(keys: LimitKey[]) {
  await prisma.$transaction([
    prisma.loginAttempt.createMany({ data: keys.map(({ key }) => ({ key })) }),
    prisma.loginAttempt.deleteMany({
      where: { createdAt: { lt: new Date(Date.now() - WINDOW_MS) } },
    }),
  ]);
}

/**
 * 로그인에 성공하면 그 이메일의 실패 기록을 지운다.
 * IP 기록은 지우지 않는다. 자기 계정으로 한 번 로그인해 IP 제한을 초기화하는 것을 막기 위해서다.
 */
export async function clearEmailFailures(email: string) {
  await prisma.loginAttempt.deleteMany({
    where: { key: hashKey(`email:${email}`) },
  });
}
