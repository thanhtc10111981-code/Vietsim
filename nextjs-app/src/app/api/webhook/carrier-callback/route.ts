export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { handleCarrierCallbackInternal } from "@/utils/carrierHelper";

export async function POST(request: Request) {
  try {
    const { orderId, step, status, details, deliveryInfo } = await request.json();
    if (!orderId || !step) {
      return NextResponse.json({ error: "Thiếu thông tin webhook bắt buộc." }, { status: 400 });
    }

    await handleCarrierCallbackInternal({ orderId, step, status, details, deliveryInfo });
    return NextResponse.json({ success: true, message: "Nhận webhook thành công!" });
  } catch (err: any) {
    return NextResponse.json({ error: "Lỗi nhận webhook: " + err.message }, { status: 500 });
  }
}
