export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/db";
import { sims, networks } from "@/db/schema";
import { eq } from "drizzle-orm";

// Helper to calculate sum of digits (Tổng điểm)
function getDigitSum(numStr: string): number {
  return numStr.replace(/\D/g, "").split("").reduce((acc, digit) => acc + parseInt(digit, 10), 0);
}

// Format number display e.g. 0988888888 -> 0988.888.888
function formatSimNumber(numStr: string): string {
  const clean = numStr.replace(/\D/g, "");
  if (clean.length === 10) {
    return `${clean.slice(0, 4)}.${clean.slice(4, 7)}.${clean.slice(7)}`;
  }
  return clean;
}

// Ensure the mobile network exists or auto-create it dynamically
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
    const body = await request.json();
    const { textData } = body;

    if (!textData) {
      return NextResponse.json({ error: "No input data provided" }, { status: 400 });
    }

    const lines = textData.split("\n");
    let importedCount = 0;
    let skippedCount = 0;

    for (const line of lines) {
      const parts = line.trim().split(/[,;|\t]/);
      if (parts.length < 2) {
        skippedCount++;
        continue;
      }

      const numRaw = parts[0].trim();
      const cleanNum = numRaw.replace(/\D/g, "");
      if (cleanNum.length < 9 || cleanNum.length > 11) {
        skippedCount++;
        continue;
      }

      // Format display
      const numDisplay = formatSimNumber(cleanNum);
      
      // Check duplication using fast Postgres indexed lookup
      const existing = await db.select({ id: sims.id }).from(sims).where(eq(sims.searchableNumber, cleanNum)).limit(1);
      const dup = existing.length > 0;
      if (dup) {
        skippedCount++;
        continue;
      }

      const price = parseInt(parts[1].replace(/\D/g, ""), 10) || 500000;
      
      // Detect carrier
      let cr: string = "Viettel";
      const prefix3 = cleanNum.slice(0, 3);
      if (["090", "093", "070", "079", "077", "076", "078", "089"].includes(prefix3)) {
        cr = "Mobifone";
      } else if (["091", "094", "088", "083", "084", "085", "081", "082"].includes(prefix3)) {
        cr = "Vinaphone";
      } else if (["092", "056", "058"].includes(prefix3)) {
        cr = "Vietnamobile";
      } else if (["099", "059"].includes(prefix3)) {
        cr = "Itelecom";
      } else if (["087"].includes(prefix3)) {
        cr = "Wintel";
      }

      if (parts[2]) {
        const reqCarrier = parts[2].trim().toLowerCase();
        if (reqCarrier.includes("viettel")) cr = "Viettel";
        else if (reqCarrier.includes("vinaphone") || reqCarrier.includes("vina")) cr = "Vinaphone";
        else if (reqCarrier.includes("mobifone") || reqCarrier.includes("mobi")) cr = "Mobifone";
        else if (reqCarrier.includes("vietnamobile")) cr = "Vietnamobile";
        else if (reqCarrier.includes("wintel")) cr = "Wintel";
        else if (reqCarrier.includes("itcl") || reqCarrier.includes("itelecom")) cr = "Itelecom";
        else {
          // Keep requested custom carrier
          cr = parts[2].trim();
        }
      }

      // Ensure network exists or dynamically create it
      const resolvedNetworkId = await ensureNetworkExists(cr);

      // Determine mandatory package if price >= 50M
      let mandatoryPackageId: string | null = null;
      if (price >= 50000000) {
        if (resolvedNetworkId === "viettel") mandatoryPackageId = "pkg-v200c";
        else if (resolvedNetworkId === "vinaphone") mandatoryPackageId = "pkg-vd149t";
        else if (resolvedNetworkId === "mobifone") mandatoryPackageId = "pkg-kc150";
      }

      // Auto classify category
      let category = "Thường";
      const last4 = cleanNum.slice(-4);
      const last5 = cleanNum.slice(-5);
      const last3 = cleanNum.slice(-3);
      
      if (last5[0] === last5[1] && last5[1] === last5[2] && last5[2] === last5[3] && last5[3] === last5[4]) {
        category = "Ngũ Quý";
      } else if (last4[0] === last4[1] && last4[1] === last4[2] && last4[2] === last4[3]) {
        category = "Tứ Quý";
      } else if (last3[0] === last3[1] && last3[1] === last3[2]) {
        category = "Tam Hoa";
      } else if (cleanNum.endsWith("6868") || cleanNum.endsWith("8686") || cleanNum.endsWith("68") || cleanNum.endsWith("86")) {
        category = "Lộc Phát";
      } else if (cleanNum.endsWith("3979") || cleanNum.endsWith("7979") || cleanNum.endsWith("39") || cleanNum.endsWith("79")) {
        category = "Thần Tài";
      } else if (cleanNum.endsWith("6789") || cleanNum.endsWith("5678") || cleanNum.endsWith("4567") || cleanNum.endsWith("1234")) {
        category = "Sảnh Tiến";
      } else if (cleanNum.length >= 6) {
        const tail6 = cleanNum.slice(-6);
        if (tail6.slice(0, 3) === tail6.slice(3)) {
          category = "Sim Taxi";
        }
      }

      if (parts[3]) {
        const reqCat = parts[3].trim();
        const validCategories = ["Tứ Quý", "Ngũ Quý", "Lộc Phát", "Thần Tài", "Sảnh Tiến", "Tam Hoa", "Sim Taxi", "Thường"];
        if (validCategories.includes(reqCat)) {
          category = reqCat;
        }
      }

      const importedId = "imp-" + Math.random().toString(36).slice(2, 9);
      
      await db.insert(sims).values({
        id: importedId,
        number: numDisplay,
        searchableNumber: cleanNum,
        carrier: cr,
        networkId: resolvedNetworkId,
        mandatoryPackageId,
        price,
        category,
        status: "Còn hàng",
        sum: getDigitSum(cleanNum),
        isHot: price > 50000000,
        notes: ""
      });
      importedCount++;
    }

    return NextResponse.json({ success: true, importedCount, skippedCount });
  } catch (err: any) {
    console.error("POST /api/sims/import error:", err);
    return NextResponse.json({ error: "Lỗi hệ thống khi import kho số: " + err.message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ 
    error: "Phương thức GET không được hỗ trợ cho endpoint này. Vui lòng sử dụng POST." 
  }, { status: 405 });
}
