import { NextRequest, NextResponse } from "next/server";
import { AuthService } from "@/modules/auth/auth-service";
import { SESSION_COOKIE_NAME, getSessionCookieOptions } from "@/modules/auth/session";
import { z } from "zod";

const LoginSchema = z.object({
  username: z.string().min(2, "Username wajib diisi"),
  password: z.string().min(4, "Kata sandi wajib diisi"),
});

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const parsed = LoginSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message || "Input login tidak valid.",
        },
        { status: 400 }
      );
    }

    const clientIp =
      req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
      req.headers.get("x-real-ip") ||
      "127.0.0.1";

    const result = await AuthService.authenticate({
      username: parsed.data.username,
      password: parsed.data.password,
      clientIp,
    });

    if (!result.success || !result.signedToken || !result.expiresAt || !result.user) {
      return NextResponse.json(
        { success: false, error: result.error || "Autentikasi gagal." },
        { status: result.statusCode || 401 }
      );
    }

    const res = NextResponse.json({
      success: true,
      user: result.user,
      expiresAt: result.expiresAt.toISOString(),
    });

    const cookieOpts = getSessionCookieOptions(result.expiresAt);
    // On localhost HTTP in local production preview, allow non-HTTPS cookie when not behind TLS
    const isHttps = req.headers.get("x-forwarded-proto") === "https" || req.url.startsWith("https://");
    res.cookies.set(SESSION_COOKIE_NAME, result.signedToken, {
      ...cookieOpts,
      secure: process.env.NODE_ENV === "production" ? isHttps : false,
    });

    return res;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : "Terjadi kesalahan saat memproses login.";
    return NextResponse.json({ success: false, error: message }, { status: 500 });
  }
}
