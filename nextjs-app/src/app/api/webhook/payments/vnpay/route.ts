export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders, sims, agents } from "@/db/schema";
import { eq, or } from "drizzle-orm";

export async function GET(request: Request) {
  return handleVNPayRequest(request);
}

export async function POST(request: Request) {
  return handleVNPayRequest(request);
}

async function handleVNPayRequest(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const queryParams: Record<string, string> = {};
    searchParams.forEach((value, key) => {
      queryParams[key] = value;
    });

    let bodyParams: Record<string, any> = {};
    if (request.method === "POST") {
      try {
        bodyParams = await request.json();
      } catch (e) {
        // Safe check for empty body
      }
    }

    const params = { ...queryParams, ...bodyParams };
    console.log("[Webhook Received - VNPay IPN Next.js]", JSON.stringify(params));

    const orderId = params.vnp_TxnRef || params.vnp_OrderInfo;
    const responseCode = params.vnp_ResponseCode;

    if (!orderId) {
      return NextResponse.json({ error: "Missing vnp_TxnRef or order identification context" }, { status: 400 });
    }

    if (responseCode !== "00") {
      return NextResponse.json({ success: false, message: `Thanh toán VNPay không thành công: ${responseCode}` });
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
      code: "00", 
      message: "Ghi nhận thanh toán VNPay thành công", 
      orderId 
    });

  } catch (err: any) {
    console.error("VNPay Webhook Error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
