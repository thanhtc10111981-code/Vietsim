export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/db";
import { sims, deletedSims, networks } from "@/db/schema";
import { eq, and, sql } from "drizzle-orm";

function getDigitSum(numStr: string): number {
  return numStr.replace(/\D/g, "").split("").reduce((acc, digit) => acc + parseInt(digit, 10), 0);
}

async function ensureNetworkExists(carrierName: string): Promise<string> {
  const nId = carrierName.toLowerCase().trim();
  const existing = await db.select({ id: networks.id }).from(networks).where(eq(networks.id, nId)).limit(1);
  if (existing.length === 0) {
    const brandColors = ["#1A202C", "#3182CE", "#319795", "#38A169", "#D69E2E", "#DD6B20", "#E53E3E"];
    const randColor = brandColors[Math.floor(Math.random() * brandColors.length)];
    await db.insert(networks).values({
      id: nId,
      name: carrierName.trim(),
      logo: randColor,
      notes: "Nhà mạng mới tự động cấu hình khi nhập kho số mới"
    });
    console.log(`[Dynamic Network Setup] Auto-created new network: ${carrierName} (${nId})`);
  }
  return nId;
}

export async function POST(request: Request) {
  try {
    const { carrier, syncUser } = await request.json();
    if (!carrier) {
      return NextResponse.json({ error: "Thiếu tên nhà mạng đồng bộ." }, { status: 400 });
    }

    const result = await performSync(carrier, syncUser || "Admin-Intranet");
    return NextResponse.json({
      success: true,
      ...result,
      message: `Đồng bộ thành công! Đã đồng bộ kho số từ hệ thống ${carrier}.`
    });
  } catch (err: any) {
    return NextResponse.json({ error: "Đồng bộ thất bại: " + err.message }, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("token");
    const carrierParam = searchParams.get("carrier");
    const syncUser = searchParams.get("syncUser") || "Cron-Scheduler";

    // Security Token Verification
    const expectedToken = process.env.SYNC_CRON_SECRET;
    if (expectedToken && token !== expectedToken) {
      return NextResponse.json(
        { error: "Không có quyền thực thi. Mã bảo mật Token không chính xác hoặc thiếu." },
        { status: 401 }
      );
    }

    // Determine which carriers to sync
    let carriersToSync: string[] = [];
    if (carrierParam) {
      carriersToSync = [carrierParam];
    } else {
      // Automatic detection: Fetch all unique carriers currently configured in the carrier sims table
      const carriersRes = await db.execute(sql`SELECT DISTINCT carrier FROM carrier_sims;`);
      carriersToSync = carriersRes.rows.map((row: any) => row.carrier as string).filter(Boolean);
    }

    if (carriersToSync.length === 0) {
      return NextResponse.json({
        success: true,
        message: "Không phát hiện thấy dữ liệu nhà mạng nào trong hệ thống giả lập để đồng bộ."
      });
    }

    const report: any[] = [];
    for (const carrier of carriersToSync) {
      const result = await performSync(carrier, syncUser);
      report.push({
        carrier,
        ...result
      });
    }

    return NextResponse.json({
      success: true,
      message: `Đã tự động chạy tiến trình đồng bộ cho ${carriersToSync.length} nhà mạng.`,
      report,
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return NextResponse.json({ error: "Lỗi đồng bộ tự động: " + err.message }, { status: 500 });
  }
}

async function performSync(carrier: string, syncUser: string) {
  const activeUser = syncUser || "System-Scheduler";
  const timestamp = new Date().toISOString();

  // 1. Load Integration Config for this carrier (Check if table carrier_integrations exists)
  let config: any = null;
  try {
    const configRes = await db.execute(sql`
      SELECT * FROM carrier_integrations 
      WHERE LOWER(id) = LOWER(${carrier}) OR LOWER(name) = LOWER(${carrier}) 
      LIMIT 1;
    `);
    config = configRes.rows[0];
  } catch (err) {
    console.log("[Carrier Config] Table carrier_integrations may not be initialized yet. Falling back to simulated mode.");
  }

  let carrierSimsList: any[] = [];
  let isApiMode = false;

  if (config && config.mode === "api" && config.sync_url) {
    isApiMode = true;
    console.log(`[Carrier API Sync] Fetching dynamic SIM data from: ${config.sync_url}`);
    
    // Configure headers
    let headers: Record<string, string> = { "Content-Type": "application/json" };
    if (config.sync_headers) {
      try {
        headers = { ...headers, ...JSON.parse(config.sync_headers) };
      } catch (e) {
        console.error("[Carrier API Sync] Error parsing sync_headers:", e);
      }
    }

    // Configure fields mapping
    let mapping: any = {};
    if (config.sync_mapping) {
      try {
        mapping = JSON.parse(config.sync_mapping);
      } catch (e) {
        console.error("[Carrier API Sync] Error parsing sync_mapping:", e);
      }
    }

    const path = mapping.sims_path || "sims";
    const numKey = mapping.number_key || "number";
    const priceKey = mapping.price_key || "price";
    const pkgKey = mapping.package_key || "assigned_package_id";

    try {
      const response = await fetch(config.sync_url, {
        method: config.sync_method || "GET",
        headers,
      });

      if (!response.ok) {
        throw new Error(`Carrier API returned status ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      
      // Extract items list based on nested path (e.g., data.sims)
      let items: any[] = [];
      if (path === "") {
        items = Array.isArray(data) ? data : [];
      } else {
        const parts = path.split(".");
        let temp = data;
        for (const part of parts) {
          if (temp && typeof temp === "object") {
            temp = temp[part];
          } else {
            break;
          }
        }
        items = Array.isArray(temp) ? temp : [];
      }

      carrierSimsList = items.map((item: any) => ({
        number: item[numKey],
        price: Number(item[priceKey] || 0),
        assigned_package_id: item[pkgKey] || null,
        status: item["status"] || item["trang_thai"] || "Available"
      })).filter(i => i.number);

      console.log(`[Carrier API Sync] Successfully fetched ${carrierSimsList.length} SIMs from remote API for ${carrier}`);
    } catch (apiErr: any) {
      console.error(`[Carrier API Sync] HTTP Sync failed for ${carrier}. Error: ${apiErr.message}`);
      throw new Error(`Không thể kết nối đến API sỉ của nhà mạng ${carrier}: ${apiErr.message}`);
    }
  } else {
    // Simulated mode or fallback - query internal carrier_sims table (get all to inspect status too)
    const carrierSimsRes = await db.execute(sql`
      SELECT * FROM carrier_sims 
      WHERE LOWER(carrier) = LOWER(${carrier});
    `);
    carrierSimsList = carrierSimsRes.rows.map((row: any) => ({
      number: row.number,
      price: Number(row.price),
      assigned_package_id: row.assigned_package_id,
      status: row.status || "Available"
    }));
    console.log(`[Carrier Simulation Sync] Read ${carrierSimsList.length} SIMs from simulated carrier inventory for ${carrier}`);
  }

  // 2. Fetch current SIMs from VietSim for this carrier
  const existingSimsList = await db.select().from(sims).where(eq(sims.carrier, carrier));
  const existingSimsMap = new Map(existingSimsList.map(s => [s.number.replace(/\D/g, ""), s]));

  let added = 0;
  let updated = 0;
  let deleted = 0;

  // Insert/Update/Explicit Sold Delete from Carrier to VietSim
  for (const cSim of carrierSimsList as any[]) {
    const cleanNum = (cSim.number as string).replace(/\D/g, "");
    const ext = existingSimsMap.get(cleanNum);
    const ptScore = getDigitSum(cleanNum);

    const nId = carrier.toLowerCase().trim();
    await ensureNetworkExists(carrier);

    const apiStatus = cSim.status ? String(cSim.status).toLowerCase() : "";
    const isInactiveOrSoldInApi = 
      apiStatus.includes("sold") || 
      apiStatus.includes("đã bán") || 
      apiStatus.includes("da ban") ||
      apiStatus.includes("deleted") || 
      apiStatus.includes("đã xóa") || 
      apiStatus.includes("da xoa") ||
      apiStatus.includes("inactive") || 
      apiStatus.includes("unav") || 
      apiStatus === "0" ||
      apiStatus === "false";

    if (isInactiveOrSoldInApi) {
      if (ext && ext.status !== "Đã bán") {
        // Move to deleted_sims
        await db.insert(deletedSims).values({
          id: "del-" + cleanNum + "-" + Date.now(),
          number: ext.number,
          carrier: ext.carrier,
          price: ext.price,
          category: ext.category,
          sum: ext.sum,
          deletedAt: timestamp,
          reason: `Đồng bộ API: Trạng thái từ nhà mạng là ${cSim.status || "Inactive/Đã bán"}`,
          syncSource: ext.syncSource || ("Carrier-API: " + carrier),
          syncUser: activeUser
        });

        // Remove from sims table
        await db.delete(sims).where(eq(sims.id, ext.id));
        deleted++;
      }
      continue; // Skip further processing for inactive/sold SIMs
    }

    if (!ext) {
      // Insert new
      const id = "sim-" + cleanNum;
      await db.insert(sims).values({
        id,
        number: cSim.number as string,
        searchableNumber: cleanNum,
        carrier,
        networkId: nId,
        price: Number(cSim.price),
        category: ptScore % 5 === 0 ? "Lộc Phát" : ptScore % 3 === 0 ? "Thần Tài" : "Số Gánh",
        status: "Available",
        sum: ptScore,
        isHot: ptScore > 45,
        syncSource: "Carrier-API: " + carrier,
        syncUser: activeUser,
        lastSyncedAt: timestamp,
        mandatoryPackageId: (cSim.assigned_package_id as string) || null
      });
      added++;
    } else {
      // Update price and package
      await db.update(sims).set({
        price: Number(cSim.price),
        mandatoryPackageId: (cSim.assigned_package_id as string) || null,
        syncSource: "Carrier-API: " + carrier,
        syncUser: activeUser,
        lastSyncedAt: timestamp
      }).where(eq(sims.id, ext.id));
      updated++;
    }
  }

  // Log sync action on carrier
  const logId = "log-" + Math.floor(Math.random() * 900000 + 100000);
  await db.execute(sql`
    INSERT INTO carrier_logs (id, order_id, sim_number, action, status, details, created_at)
    VALUES (${logId}, NULL, NULL, 'SYNC', 'SUCCESS', ${`Đồng bộ hoàn tất nhà mạng ${carrier}. Thêm mới: ${added}, Cập nhật: ${updated}, Xóa Delta (Trạng thái Inactive/Bán): ${deleted}`}, ${timestamp});
  `);

  return { added, updated, deleted };
}
