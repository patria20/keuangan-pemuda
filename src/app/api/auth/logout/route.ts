import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/modules/auth/session";
import { AuthService } from "@/modules/auth/auth-service";

export async function POST(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  if (token) {
    const session = AuthService.getSessionFromSignedToken(token);
    await AuthService.revokeSession(token, session?.userId);
  }

  const res = NextResponse.json({ success: true, message: "Sesi berhasil diakhiri." });
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    path: "/",
    maxAge: 0,
  });
  return res;
}
