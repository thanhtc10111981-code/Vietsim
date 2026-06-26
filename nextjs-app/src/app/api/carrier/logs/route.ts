export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/db";
import { sql } from "drizzle-orm";

export async function GET() {
  try {
    const result = await db.execute(sql`SELECT * FROM carrier_logs ORDER BY created_at DESC LIMIT 100;`);
    return NextResponse.json({ success: true, logs: result.rows });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Lỗi lấy nhật ký nhà mạng: " + err.message },
      { status: 500 }
    );
  }
}
