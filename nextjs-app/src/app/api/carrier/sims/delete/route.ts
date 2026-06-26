export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/db";
import { sql } from "drizzle-orm";

export async function POST(request: Request) {
  try {
    const { id } = await request.json();
    if (!id) {
      return NextResponse.json(
        { error: "Thiếu ID SIM cần xóa." },
        { status: 400 }
      );
    }

    await db.execute(sql`DELETE FROM carrier_sims WHERE id = ${id};`);
    return NextResponse.json({ success: true, message: "Đã xóa SIM khỏi kho nhà mạng." });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Lỗi xóa SIM: " + err.message },
      { status: 500 }
    );
  }
}
