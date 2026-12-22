import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME } from "@/modules/auth/session";
import { AuthService } from "@/modules/auth/auth-service";
import { ROLE_PERMISSIONS } from "@/modules/auth/rbac";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;

  if (token) {
    const session = AuthService.getSessionFromSignedToken(token);
    if (session) {
      return NextResponse.json({
        success: true,
        authenticated: true,
        user: {
          userId: session.userId,
          username: session.username,
          fullName: session.fullName,
          role: session.role,
          department: session.department,
        },
        permissions: ROLE_PERMISSIONS[session.role] || [],
      });
    }
  }

  // In non-production mode, return workspace default metadata cleanly
  if (process.env.NODE_ENV !== "production" || process.env.ALLOW_DEV_DEFAULT_SESSION === "true") {
    const fallback = AuthService.getUserByUsername("bendahara");
    if (fallback) {
      return NextResponse.json({
        success: true,
        authenticated: false,
        devWorkspaceMode: true,
        user: {
          userId: fallback.id,
          username: fallback.username,
          fullName: fallback.fullName,
          role: fallback.role,
          department: fallback.department,
        },
        permissions: ROLE_PERMISSIONS[fallback.role] || [],
      });
    }
  }

  return NextResponse.json(
    {
      success: true,
      authenticated: false,
      user: null,
      permissions: [],
    },
    { status: 200 }
  );
}
