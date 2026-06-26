import { db } from "@/db";
import { orders } from "@/db/schema";
import { eq, sql } from "drizzle-orm";

// Internal unified handler for callback updates to maintain consistency across Next.js API endpoints
export async function handleCarrierCallbackInternal(payload: {
  orderId: string;
  step: string;
  status: string;
  details: string;
  deliveryInfo: string | null;
}) {
  const { orderId, step, status, details, deliveryInfo } = payload;
  const timestamp = new Date().toISOString();

  // 1. Fetch order
  const orderList = await db.select().from(orders).where(eq(orders.id, orderId));
  if (orderList.length === 0) {
    throw new Error(`Order ${orderId} not found in database.`);
  }
  const order = orderList[0];

  // 2. Decode existing logs and append
  let currentLogs: any[] = [];
  if (order.carrierLogs) {
    try {
      currentLogs = JSON.parse(order.carrierLogs);
    } catch (e) {
      currentLogs = [{ step: "old_log", time: timestamp, details: order.carrierLogs }];
    }
  }

  currentLogs.push({
    step,
    time: timestamp,
    details
  });

  // 3. Determine next status state
  let nextCarrierStatus = order.carrierStatus;
  let nextOrderStatus = order.status;
  let nextPaymentStatus = order.paymentStatus;
  let finalAddress = order.customerAddress;

  if (step === "connected_sim") {
    nextCarrierStatus = "connected_sim";
  } else if (step === "registered_subscriber") {
    nextCarrierStatus = "registered_subscriber";
  } else if (step === "completed_dispatch") {
    nextCarrierStatus = "completed_dispatch";
    nextOrderStatus = "Đã hoàn thành"; // Update VietSim order to Success!
    nextPaymentStatus = "Đã thanh toán"; // Ensure paid

    // Store dispatch info in customer address or append to logs
    if (deliveryInfo) {
      try {
        const info = JSON.parse(deliveryInfo);
        if (info.type === "esim") {
          finalAddress = `${order.customerAddress || ""} | [eSIM QR Code]: ${info.qrCode}`;
        } else {
          finalAddress = `${order.customerAddress || ""} | [Vận đơn]: ${info.trackingCode}`;
        }
      } catch (e) {}
    }
  }

  // 4. Update order in database
  await db.update(orders).set({
    carrierStatus: nextCarrierStatus,
    carrierLogs: JSON.stringify(currentLogs),
    status: nextOrderStatus,
    paymentStatus: nextPaymentStatus,
    customerAddress: finalAddress
  }).where(eq(orders.id, orderId));

  // 5. Update Carrier Sims database row to final status if completed
  if (step === "completed_dispatch") {
    const cleanNum = order.simNumber.replace(/\D/g, "");
    await db.execute(sql`
      UPDATE carrier_sims 
      SET status = 'Completed', 
          updated_at = ${timestamp}
      WHERE REPLACE(number, '.', '') = ${cleanNum};
    `);
  }

  // 6. Log carrier transaction
  const logId = "log-" + Math.floor(Math.random() * 900000 + 100000);
  await db.execute(sql`
    INSERT INTO carrier_logs (id, order_id, sim_number, action, status, details, created_at)
    VALUES (${logId}, ${orderId}, ${order.simNumber}, ${step.toUpperCase()}, ${status}, ${details}, ${timestamp});
  `);

  console.log(`[Carrier Simulation Callback Next.js] Successfully processed callback for ${orderId} -> Step: ${step}`);
}
