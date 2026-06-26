export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { readSecrets } from "@/utils/secrets";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { amount, orderId, provider } = body;

    if (!amount || !orderId || !provider) {
      return NextResponse.json({ error: "Missing required fields (amount, orderId, provider)" }, { status: 400 });
    }

    const sec = await readSecrets();
    
    // Check if provider is enabled
    if (provider === "vietqr" && !sec.vietqr_enabled) {
      return NextResponse.json({ error: "VietQR channel is disabled by site admin." }, { status: 400 });
    }
    if (provider === "momo" && !sec.momo_enabled) {
      return NextResponse.json({ error: "Momo channel is disabled by site admin." }, { status: 400 });
    }
    if (provider === "vnpay" && !sec.vnpay_enabled) {
      return NextResponse.json({ error: "VNPay channel is disabled by site admin." }, { status: 400 });
    }

    const transactionId = "TXN-PARTNER-" + Math.random().toString(36).substring(2, 10).toUpperCase();
    
    return NextResponse.json({
      success: true,
      message: "Payment transaction initiated successfully via partner gateway.",
      transactionId,
      amount,
      provider,
      paymentUrl: `https://kho-sim.vn/api/partner/payments/checkout-mock?txn=${transactionId}`,
      createdAt: new Date().toISOString()
    });

  } catch (err: any) {
    console.error("POST /api/partner/payments/initiate error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
