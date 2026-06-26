export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { eq } from "drizzle-orm";
import { handleCarrierCallbackInternal } from "@/utils/carrierHelper";

export async function POST(request: Request) {
  try {
    const { orderId, step } = await request.json();
    if (!orderId || !step) {
      return NextResponse.json({ error: "Thiếu mã đơn hàng hoặc bước duyệt." }, { status: 400 });
    }

    const list = await db.select().from(orders).where(eq(orders.id, orderId));
    if (list.length === 0) {
      return NextResponse.json({ error: "Không thấy đơn hàng." }, { status: 404 });
    }
    const order = list[0];

    const subInfo = order.carrierSubscriberInfo ? JSON.parse(order.carrierSubscriberInfo) : {};
    const carrier = order.carrier;
    const simNumber = order.simNumber;

    let callbackPayload: any = {
      orderId,
      step,
      status: "SUCCESS"
    };

    if (step === "connected_sim") {
      callbackPayload.details = `[Duyệt Thủ Công] Nhà mạng ${carrier} phê duyệt: Đã đấu nối thành công SIM ${simNumber} kèm gói cước ${subInfo.packageId || "Mặc định"}.`;
    } else if (step === "registered_subscriber") {
      callbackPayload.details = `[Duyệt Thủ Công] Nhà mạng ${carrier} phê duyệt: Đăng ký thành công thông tin chính chủ cho khách hàng ${order.customerName} (CCCD: ${subInfo.subscriberIdCard || "Đã phê duyệt"}).`;
    } else if (step === "completed_dispatch") {
      const isEsim = simNumber.toLowerCase().includes("esim") || Math.random() > 0.5;
      const deliveryData = isEsim
        ? { type: "esim", qrCode: "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=LPA:1$RSP-MOCK.VIETSIM.VN$ESIM-" + simNumber.replace(/\D/g, "") }
        : { type: "physical", trackingCode: "VTP-MANUAL-" + Math.floor(Math.random() * 90000000 + 10000000) };

      callbackPayload.details = isEsim
        ? `[Duyệt Thủ Công] Cấp phát eSIM thành công. Đã gửi mã QR code cấu hình eSIM cho khách hàng.`
        : `[Duyệt Thủ Công] Đã bàn giao SIM vật lý cho bưu tá giao nhận. Mã vận đơn: ${deliveryData.trackingCode}.`;
      callbackPayload.deliveryInfo = JSON.stringify(deliveryData);
    } else {
      return NextResponse.json({ error: "Bước duyệt không hợp lệ." }, { status: 400 });
    }

    await handleCarrierCallbackInternal(callbackPayload);
    return NextResponse.json({ success: true, message: `Đã duyệt duyệt thành công bước [${step}] cho đơn hàng ${orderId}.` });
  } catch (err: any) {
    return NextResponse.json({ error: "Lỗi duyệt thủ công: " + err.message }, { status: 500 });
  }
}
