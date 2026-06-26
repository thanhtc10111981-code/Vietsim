export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/db";
import { sql } from "drizzle-orm";

export async function GET() {
  try {
    const result = await db.execute(sql`SELECT * FROM carrier_sims ORDER BY number ASC;`);
    return NextResponse.json({ success: true, sims: result.rows });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Lỗi lấy kho số nhà mạng: " + err.message },
      { status: 500 }
    );
  }
}
