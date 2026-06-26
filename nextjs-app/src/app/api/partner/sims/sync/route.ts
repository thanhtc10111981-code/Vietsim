export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/db";
import { sims, packages } from "@/db/schema";
import { readSecrets } from "@/utils/secrets";
import { sql } from "drizzle-orm";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sec = await readSecrets();
    
    // Check Authorization (token from header or query param)
    const headerKey = request.headers.get("x-partner-key");
    const queryKey = searchParams.get("apiKey");
    const apiKey = headerKey || queryKey;
    
    if (apiKey !== sec.api_partner_sync_stock_key) {
      return NextResponse.json({ error: "Unauthorized: Invalid x-partner-key token." }, { status: 403 });
    }

    const page = Math.max(parseInt(searchParams.get("page") || "1", 10), 1);
    const limit = Math.min(Math.max(parseInt(searchParams.get("limit") || "100", 10), 1), 1000);
    const offset = (page - 1) * limit;

    // Total count of SIMs
    const countRes = await db.select({ count: sql<number>`count(*)` }).from(sims);
    const totalCount = Number(countRes[0]?.count || 0);

    // Pagination query
    const list = await db.select().from(sims).limit(limit).offset(offset);
    const pkgs = await db.select().from(packages);
    const pkgMap = new Map(pkgs.map(p => [p.id, p]));

    const enrichedList = list.map(sim => {
      let mobilePlan = "";
      if (sim.mandatoryPackageId && pkgMap.has(sim.mandatoryPackageId)) {
        const pkg = pkgMap.get(sim.mandatoryPackageId)!;
        mobilePlan = `${pkg.name} (${pkg.dataLimitText || `${pkg.dataGb}GB`}, Gói cam kết bắt buộc)`;
      } else {
        const lowerCarrier = sim.carrier.toLowerCase().trim();
        if (lowerCarrier === "viettel") {
          mobilePlan = "SD135 (5GB/Ngày Data, miễn phí gọi mạng, 135.000đ/tháng)";
        } else if (lowerCarrier === "vinaphone" || lowerCarrier === "vina") {
          mobilePlan = "YOLO100 (1GB/Ngày Data tốc độ cao, 100.000đ/tháng)";
        } else if (lowerCarrier === "mobifone" || lowerCarrier === "mobi") {
          mobilePlan = "TK135 (7GB/Ngày Data tốc độ cao, 135.000đ/tháng)";
        } else {
          mobilePlan = "WIN89 (Data tốc độ cao không giới hạn, 89.000đ/tháng)";
        }
      }

      return {
        id: sim.id,
        simNumber: sim.number,
        rawNumber: sim.searchableNumber,
        carrier: sim.carrier,
        priceInVND: sim.price,
        wholesaleDiscountPercent: sim.category === "Ngũ Quý" ? 20 : 15,
        status: sim.status === "Còn hàng" ? "AVAILABLE" : "SOLD",
        associatedPlan: mobilePlan,
        syncedVia: sec.api_partner_sync_stock_url
      };
    });

    return NextResponse.json({
      success: true,
      partnerUrlUsed: sec.api_partner_sync_stock_url,
      totalCount: totalCount,
      currentPage: page,
      totalPages: Math.ceil(totalCount / limit),
      limit: limit,
      sims: enrichedList
    });

  } catch (err: any) {
    console.error("GET /api/partner/sims/sync error:", err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
