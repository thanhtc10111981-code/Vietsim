export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/db";
import { sql } from "drizzle-orm";

function formatSimNumber(numStr: string): string {
  const clean = numStr.replace(/\D/g, "");
  if (clean.length === 10) {
    return `${clean.slice(0, 4)}.${clean.slice(4, 7)}.${clean.slice(7)}`;
  }
  return clean;
}

export async function POST(request: Request) {
  try {
    const { number, carrier, price, assignedPackageId } = await request.json();
    if (!number || !carrier || !price) {
      return NextResponse.json(
        { error: "Thiếu thông tin số SIM, nhà mạng hoặc giá." },
        { status: 400 }
      );
    }

    const cleanNum = number.replace(/\D/g, "");
    const formattedNum = formatSimNumber(cleanNum);
    const id = "carsim-" + cleanNum;
    
    await db.execute(sql`
      INSERT INTO carrier_sims (id, number, carrier, price, status, assigned_package_id, updated_at)
      VALUES (${id}, ${formattedNum}, ${carrier}, ${price}, 'Available', ${assignedPackageId || null}, ${new Date().toISOString()})
      ON CONFLICT (id) DO UPDATE SET price = EXCLUDED.price, assigned_package_id = EXCLUDED.assigned_package_id, status = 'Available';
    `);

    return NextResponse.json({ success: true, message: "Đã thêm SIM vào kho của nhà mạng thành công." });
  } catch (err: any) {
    return NextResponse.json(
      { error: "Lỗi thêm SIM: " + err.message },
      { status: 500 }
    );
  }
}
