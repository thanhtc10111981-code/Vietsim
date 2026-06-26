export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders, sims, agents } from "@/db/schema";
import { eq, or } from "drizzle-orm";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    console.log("[Webhook Received - VietQR Next.js]", JSON.stringify(body));

    let orderId: string | null = null;
    let amount = 0;
    let reference = "";

    const description = (body.description || body.content || body.memo || body.addInfo || body.transactionContent || "").toString();
    const orderIdMatch = description.match(/ord-\d+/i) || description.match(/ord-[a-zA-Z0-9]+/i);
    
    if (orderIdMatch) {
      orderId = orderIdMatch[0].toLowerCase();
    } else if (body.orderCode) {
      orderId = "ord-" + body.orderCode;
    } else if (body.orderId) {
      orderId = body.orderId;
    }

    amount = Number(body.amount || body.transferAmount || 0);
    reference = (body.referenceCode || body.transactionId || body.id || Math.random().toString()).toString();

    if (!orderId) {
      return NextResponse.json({ 
        success: false, 
        message: "Nhận webhook thành công nhưng không tìm thấy mã đơn hàng (ord-XXXX) trong nội dung chuyển khoản sỉ.",
        receivedBody: body 
      });
    }

    const list = await db.select().from(orders).where(
      or(
        eq(orders.id, orderId),
        eq(orders.id, orderId.toUpperCase()),
        eq(orders.id, orderId.toLowerCase())
      )
    );
    if (list.length === 0) {
      return NextResponse.json({ success: false, message: `Mã đơn hàng ${orderId} không tồn tại trong hệ thống.` });
    }
    const order = list[0];

    // Mark order as paid and sim card as sold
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

    console.log(`[Webhook VietQR Success] Marked order ${orderId} as Paid & SIM ${order.simNumber} as SOLD.`);
    
    return NextResponse.json({ 
      success: true, 
      code: "00", 
      message: "Ghi nhận thanh toán VietQR thành công", 
      orderId, 
      amount, 
      reference 
    });

  } catch (err: any) {
    console.error("VietQR Webhook Error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
