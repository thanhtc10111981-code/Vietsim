export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { readSecrets } from "@/utils/secrets";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { transactionId, status, secureHash, provider } = body;

    if (!transactionId || !status) {
      return NextResponse.json({ error: "Missing transactionId or status" }, { status: 400 });
    }

    const sec = await readSecrets();
    const activeProvider = provider || "momo";
    const webhookTarget = sec[`api_payment_webhook_${activeProvider}_url`] || "https://kho-sim.vn/api/payments/webhook-fallback";

    return NextResponse.json({
      success: true,
      message: "Webhook processed internally.",
      mockDelivery: {
        targetUrl: webhookTarget,
        deliveredAt: new Date().toISOString(),
        payload: { transactionId, status, secureHash, partnerNotified: true }
      }
    });

  } catch (err: any) {
    console.error("POST /api/partner/payments/webhook error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
