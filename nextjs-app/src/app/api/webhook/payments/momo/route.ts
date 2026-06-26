export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders, sims, agents } from "@/db/schema";
import { eq, or } from "drizzle-orm";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    console.log("[Webhook Received - MoMo IPN Next.js]", JSON.stringify(body));

    const { orderId, resultCode, amount, message, transId } = body;

    if (!orderId) {
      return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
    }

    if (Number(resultCode) !== 0) {
      return NextResponse.json({ success: false, message: `Thanh toán MoMo thất bại với mã kết quả ${resultCode}` });
    }

    const list = await db.select().from(orders).where(
      or(
        eq(orders.id, orderId),
        eq(orders.id, orderId.toUpperCase()),
        eq(orders.id, orderId.toLowerCase())
      )
    );
    if (list.length === 0) {
      return NextResponse.json({ success: false, message: `Mã đơn ${orderId} không tìm thấy.` });
    }
    const order = list[0];

    await db.update(sims).set({ status: "Đã bán" }).where(eq(sims.id, order.simId));
    await db.update(orders).set({
      paymentStatus: "Đã thanh toán",
      status: "Đang xử lý"
    }).where(eq(orders.id, order.id));

    if (order.agentId) {
      const agentList = await db.select().from(agents).where(eq(agents.id, order.agentId));
      if (agentList.length > 0) {
        const agent = agentList[0];
        const commission = order.price - order.discountPrice;
        await db.update(agents).set({
          commissionEarned: agent.commissionEarned + commission,
          totalSales: agent.totalSales + order.price
        }).where(eq(agents.id, agent.id));
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: "Ghi nhận thanh toán MoMo thành công", 
      orderId, 
      amount, 
      transId 
    });

  } catch (err: any) {
    console.error("MoMo Webhook Error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
