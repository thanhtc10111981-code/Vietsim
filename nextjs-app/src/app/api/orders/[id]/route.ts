export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { eq } from "drizzle-orm";

export async function GET(request: Request, { params }: { params: any }) {
  try {
    const resolvedParams = await params;
    const id = resolvedParams?.id;

    if (!id) {
      return NextResponse.json({ error: "Yêu cầu mã đơn hàng hợp lệ." }, { status: 400 });
    }

    const list = await db.select().from(orders).where(eq(orders.id, id));
    if (list.length === 0) {
      return NextResponse.json({ error: `Không tìm thấy đơn hàng với mã: ${id}` }, { status: 404 });
    }
    return NextResponse.json(list[0]);
  } catch (err: any) {
    console.error("GET /api/orders/[id] error:", err);
    return NextResponse.json({ error: "Thất bại khi lấy chi tiết đơn hàng: " + err.message }, { status: 500 });
  }
}
