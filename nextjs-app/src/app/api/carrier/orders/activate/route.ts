export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/db";
import { orders } from "@/db/schema";
import { eq, sql } from "drizzle-orm";
import { handleCarrierCallbackInternal } from "@/utils/carrierHelper";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { orderId, simNumber, carrier, customerName, customerPhone, customerAddress, packageId, subscriberIdCard, simulateMode } = body;
    
    if (!orderId || !simNumber) {
      return NextResponse.json({ error: "Thiếu mã đơn hàng hoặc số SIM để đấu nối." }, { status: 400 });
    }

    const timestamp = new Date().toISOString();
    const logId = "act-" + Math.floor(Math.random() * 90000 + 10000);
    const mode = simulateMode || "auto"; // 'auto' or 'manual'

    // 1. Update order with initial carrier status & details
    const initLogs = [
      { step: "activation_request", time: timestamp, details: `Đã gửi yêu cầu đấu nối & đăng ký thông tin sang nhà mạng ${carrier}. Chế độ xử lý: ${mode === 'auto' ? 'Tự động' : 'Thủ công (Admin duyệt)'}.` }
    ];

    const subscriberDetails = {
      subscriberName: customerName,
      subscriberPhone: customerPhone,
      subscriberIdCard: subscriberIdCard || "Chưa cung cấp (Đại lý bổ sung sau)",
      subscriberAddress: customerAddress || "Tự nhận",
      packageId: packageId || "Không có",
      mode
    };

    await db.update(orders).set({
      carrierStatus: "pending_activation",
      carrierLogs: JSON.stringify(initLogs),
      carrierSubscriberInfo: JSON.stringify(subscriberDetails)
    }).where(eq(orders.id, orderId));

    // Check if real API config exists for this carrier
    let config: any = null;
    try {
      const configRes = await db.execute(sql`
        SELECT * FROM carrier_integrations 
        WHERE LOWER(id) = LOWER(${carrier}) OR LOWER(name) = LOWER(${carrier}) 
        LIMIT 1;
      `);
      config = configRes.rows[0];
    } catch (e) {
      console.log("[Carrier Config Check] Table carrier_integrations doesn't exist yet.");
    }

    if (config && config.mode === "api" && config.activate_url) {
      console.log(`[Carrier API Activation] Forwarding activation request to: ${config.activate_url}`);
      
      // Prepare custom headers
      let headers: Record<string, string> = { "Content-Type": "application/json" };
      if (config.activate_headers) {
        try {
          headers = { ...headers, ...JSON.parse(config.activate_headers) };
        } catch (e) {
          console.error("[Carrier API Activation] Error parsing activate_headers:", e);
        }
      }

      // Send actual request
      try {
        const response = await fetch(config.activate_url, {
          method: config.activate_method || "POST",
          headers,
          body: JSON.stringify({
            orderId,
            simNumber,
            carrier,
            customerName,
            customerPhone,
            customerAddress,
            packageId,
            subscriberIdCard,
            webhookUrl: `/api/webhook/carrier-callback`
          })
        });

        if (!response.ok) {
          throw new Error(`Carrier API returned status ${response.status}: ${response.statusText}`);
        }

        const resData = await response.json();
        console.log(`[Carrier API Activation] Success reply:`, resData);

        // Log on carrier logs table
        await db.execute(sql`
          INSERT INTO carrier_logs (id, order_id, sim_number, action, status, details, created_at)
          VALUES (${logId}, ${orderId}, ${simNumber}, 'ACTIVATION_REQUEST', 'SUCCESS', ${`Đã chuyển tiếp yêu cầu đấu nối sang API nhà mạng thật thành công.`}, ${timestamp});
        `);

        return NextResponse.json({
          success: true,
          message: `Đã chuyển tiếp yêu cầu kích hoạt thành công sang API của nhà mạng ${carrier}. Chờ phản hồi qua Webhook callback.`,
          carrierStatus: "pending_activation"
        });

      } catch (apiErr: any) {
        console.error(`[Carrier API Activation] Dispatch failed:`, apiErr);
        // Fallback to simulated mode or log error
        await db.execute(sql`
          INSERT INTO carrier_logs (id, order_id, sim_number, action, status, details, created_at)
          VALUES (${logId}, ${orderId}, ${simNumber}, 'ACTIVATION_REQUEST', 'FAILED', ${`Lỗi chuyển tiếp đến API nhà mạng: ${apiErr.message}`}, ${timestamp});
        `);
        return NextResponse.json({
          error: `Không thể kết nối đến API Đấu nối của nhà mạng ${carrier}: ${apiErr.message}`
        }, { status: 502 });
      }
    }

    // 2. Simulated Mode - Update Carrier Sims status if present
    const cleanNum = simNumber.replace(/\D/g, "");
    await db.execute(sql`
      UPDATE carrier_sims 
      SET status = 'Processing', 
          subscriber_name = ${customerName}, 
          subscriber_phone = ${customerPhone},
          subscriber_id_card = ${subscriberIdCard || null},
          subscriber_address = ${customerAddress || null},
          assigned_package_id = ${packageId || null},
          updated_at = ${timestamp}
      WHERE REPLACE(number, '.', '') = ${cleanNum};
    `);

    // 3. Log on Carrier side
    await db.execute(sql`
      INSERT INTO carrier_logs (id, order_id, sim_number, action, status, details, created_at)
      VALUES (${logId}, ${orderId}, ${simNumber}, 'ACTIVATION_REQUEST', 'PENDING', ${`Yêu cầu kích hoạt SIM từ VietSim cho KH ${customerName}. Gói cước: ${packageId || 'Không'}.`}, ${timestamp});
    `);

    // 4. If Auto Mode, run background timers for async processing callbacks!
    if (mode === "auto") {
      triggerAutoActivationFlow(orderId, simNumber, carrier, customerName, customerPhone, customerAddress, packageId, subscriberIdCard);
    }

    return NextResponse.json({
      success: true,
      message: `Đã gửi yêu cầu kích hoạt thành công sang nhà mạng ${carrier}. Trạng thái: Chờ xử lý (${mode === 'auto' ? 'Auto' : 'Manual'}).`,
      carrierStatus: "pending_activation"
    });
  } catch (err: any) {
    console.error("Carrier activation request error in Next.js:", err);
    return NextResponse.json({ error: "Lỗi gửi yêu cầu kích hoạt: " + err.message }, { status: 500 });
  }
}

// Helper for Auto Activation Asynchronous progression
function triggerAutoActivationFlow(
  orderId: string, 
  simNumber: string, 
  carrier: string, 
  customerName: string, 
  customerPhone: string, 
  customerAddress: string, 
  packageId: string | null, 
  subscriberIdCard: string | null
) {
  // Step 1: Connect SIM (Đấu nối sim) after 3.5 seconds
  setTimeout(async () => {
    try {
      console.log(`[Carrier Simulation Next.js Auto] Step 1: Connecting SIM for order ${orderId}`);
      await handleCarrierCallbackInternal({
        orderId,
        step: "connected_sim",
        status: "SUCCESS",
        details: `[Hệ thống nhà mạng ${carrier}] Đã hoàn tất đấu nối SIM ${simNumber} lên trạm gốc viễn thông, gán thành công gói cước ${packageId || "Mặc định"}.`,
        deliveryInfo: null
      });

      // Step 2: Register Subscriber (Đăng ký thông tin) after another 3.5 seconds
      setTimeout(async () => {
        try {
          console.log(`[Carrier Simulation Next.js Auto] Step 2: Registering Subscriber for order ${orderId}`);
          await handleCarrierCallbackInternal({
            orderId,
            step: "registered_subscriber",
            status: "SUCCESS",
            details: `[Hệ thống nhà mạng ${carrier}] Đã hoàn tất phê duyệt hồ sơ & Đăng ký thông tin chính chủ cho thuê bao ${simNumber} (KH: ${customerName}, CMND/CCCD: ${subscriberIdCard || "Đã xác minh"}).`,
            deliveryInfo: null
          });

          // Step 3: Deliver SIM (Giao hàng vật lý / eSIM QR) after another 4 seconds
          setTimeout(async () => {
            try {
              console.log(`[Carrier Simulation Next.js Auto] Step 3: Delivering SIM for order ${orderId}`);
              const isEsim = simNumber.toLowerCase().includes("esim") || (packageId && packageId.toLowerCase().includes("esim")) || Math.random() > 0.5;
              const deliveryData = isEsim 
                ? { type: "esim", qrCode: "https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=LPA:1$RSP-MOCK.VIETSIM.VN$ESIM-" + simNumber.replace(/\D/g, "") }
                : { type: "physical", trackingCode: "VTP-" + Math.floor(Math.random() * 90000000 + 10000000) };

              const stepDetails = isEsim
                ? `[Hệ thống nhà mạng ${carrier}] Đã cấp phát eSIM thành công. Gửi mã QR eSIM qua email ${customerName.toLowerCase().replace(/\s+/g, "")}@vietsim.vn.`
                : `[Hệ thống nhà mạng ${carrier}] Đã đóng gói SIM vật lý và bàn giao cho Viettel Post. Mã vận đơn: ${deliveryData.trackingCode}.`;

              await handleCarrierCallbackInternal({
                orderId,
                step: "completed_dispatch",
                status: "SUCCESS",
                details: stepDetails,
                deliveryInfo: JSON.stringify(deliveryData)
              });
            } catch (e) {
              console.error("Auto Flow Step 3 error in Next.js:", e);
            }
          }, 4000);

        } catch (e) {
          console.error("Auto Flow Step 2 error in Next.js:", e);
        }
      }, 3500);

    } catch (e) {
      console.error("Auto Flow Step 1 error in Next.js:", e);
    }
  }, 3500);
}
