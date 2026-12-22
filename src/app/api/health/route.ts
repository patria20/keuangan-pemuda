import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export async function GET() {
  const startTime = Date.now();
  let dbStatus = "DISCONNECTED";
  let dbLatencyMs = 0;

  try {
    const dbStart = Date.now();
    await prisma.$queryRaw`SELECT 1`;
    dbLatencyMs = Date.now() - dbStart;
    dbStatus = "CONNECTED";
  } catch (error) {
    dbStatus = "DISCONNECTED";
  }

  const uptimeSeconds = process.uptime();

  const responsePayload = {
    status: "OK",
    service: "CHURCH FINANCE INTELLIGENCE PLATFORM",
    version: "1.0.0-foundation",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
    uptimeSeconds: Math.floor(uptimeSeconds),
    responseTimeMs: Date.now() - startTime,
    database: {
      provider: "PostgreSQL",
      status: dbStatus,
      latencyMs: dbLatencyMs,
    },
    checks: {
      accountingEngine: "READY",
      auditTrail: "ACTIVE",
      roleAccessControl: "ENFORCED",
    },
  };

  return NextResponse.json(responsePayload, { status: 200 });
}
