import { buildHealthReport, toErrorResponse } from '@docflow/core';
import { NextResponse } from 'next/server';
import { SERVICE_NAME, SERVICE_VERSION, STARTED_AT } from '@/lib/service';

export const dynamic = 'force-dynamic';

export function GET() {
  try {
    const report = buildHealthReport({
      service: SERVICE_NAME,
      version: SERVICE_VERSION,
      startedAt: STARTED_AT,
    });
    return NextResponse.json(report, { headers: { 'Cache-Control': 'no-store' } });
  } catch (err) {
    const { status, body } = toErrorResponse(err);
    return NextResponse.json(body, { status });
  }
}
