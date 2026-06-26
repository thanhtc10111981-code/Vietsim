export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/db";
import { sql } from "drizzle-orm";

export async function GET() {
  try {
    const result = await db.execute(sql`SELECT * FROM carrier_packages ORDER BY name ASC;`);
    return NextResponse.json({ success: true, packages: result.rows });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Lỗi lấy danh mục gói cước nhà mạng: " + err.message },
      { status: 500 }
    );
  }
}
