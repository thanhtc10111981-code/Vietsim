export const dynamic = "force-dynamic";

import { NextResponse } from "next/server";
import { db } from "@/db";
import { sql } from "drizzle-orm";

export async function GET() {
  try {
    // Ensure table exists
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS carrier_integrations (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        mode TEXT NOT NULL DEFAULT 'simulated',
        sync_url TEXT,
        sync_method TEXT DEFAULT 'GET',
        sync_headers TEXT,
        sync_mapping TEXT,
        activate_url TEXT,
        activate_method TEXT DEFAULT 'POST',
        activate_headers TEXT,
        webhook_secret TEXT,
        status TEXT DEFAULT 'active',
        updated_at TEXT
      );
    `);

    // Fetch integrations
    let result = await db.execute(sql`SELECT * FROM carrier_integrations ORDER BY id ASC;`);
    
    // Seed default simulated configurations if empty
    if (result.rows.length === 0) {
      const timestamp = new Date().toISOString();
      const defaults = [
        {
          id: "viettel",
          name: "Viettel",
          mode: "simulated",
          sync_url: "/api/carrier/sims",
          sync_method: "GET",
          sync_headers: "{}",
          sync_mapping: JSON.stringify({
            sims_path: "sims",
            number_key: "number",
            price_key: "price",
            package_key: "assigned_package_id"
          }),
          activate_url: "/api/carrier/orders/activate",
          activate_method: "POST",
          activate_headers: "{}",
          webhook_secret: "viettel-secret-key-123"
        },
        {
          id: "vinaphone",
          name: "VinaPhone",
          mode: "simulated",
          sync_url: "/api/carrier/sims",
          sync_method: "GET",
          sync_headers: "{}",
          sync_mapping: JSON.stringify({
            sims_path: "sims",
            number_key: "number",
            price_key: "price",
            package_key: "assigned_package_id"
          }),
          activate_url: "/api/carrier/orders/activate",
          activate_method: "POST",
          activate_headers: "{}",
          webhook_secret: "vinaphone-secret-key-123"
        },
        {
          id: "mobifone",
          name: "MobiFone",
          mode: "simulated",
          sync_url: "/api/carrier/sims",
          sync_method: "GET",
          sync_headers: "{}",
          sync_mapping: JSON.stringify({
            sims_path: "sims",
            number_key: "number",
            price_key: "price",
            package_key: "assigned_package_id"
          }),
          activate_url: "/api/carrier/orders/activate",
          activate_method: "POST",
          activate_headers: "{}",
          webhook_secret: "mobifone-secret-key-123"
        },
        {
          id: "wintel",
          name: "Wintel",
          mode: "simulated",
          sync_url: "/api/carrier/sims",
          sync_method: "GET",
          sync_headers: "{}",
          sync_mapping: JSON.stringify({
            sims_path: "sims",
            number_key: "number",
            price_key: "price",
            package_key: "assigned_package_id"
          }),
          activate_url: "/api/carrier/orders/activate",
          activate_method: "POST",
          activate_headers: "{}",
          webhook_secret: "wintel-secret-key-123"
        }
      ];

      for (const item of defaults) {
        await db.execute(sql`
          INSERT INTO carrier_integrations (id, name, mode, sync_url, sync_method, sync_headers, sync_mapping, activate_url, activate_method, activate_headers, webhook_secret, status, updated_at)
          VALUES (${item.id}, ${item.name}, ${item.mode}, ${item.sync_url}, ${item.sync_method}, ${item.sync_headers}, ${item.sync_mapping}, ${item.activate_url}, ${item.activate_method}, ${item.activate_headers}, ${item.webhook_secret}, 'active', ${timestamp})
          ON CONFLICT (id) DO NOTHING;
        `);
      }

      result = await db.execute(sql`SELECT * FROM carrier_integrations ORDER BY id ASC;`);
    }

    return NextResponse.json({ success: true, integrations: result.rows });
  } catch (err: any) {
    return NextResponse.json({ error: "Lỗi tải cấu hình nhà mạng: " + err.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    // Ensure table exists
    await db.execute(sql`
      CREATE TABLE IF NOT EXISTS carrier_integrations (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        mode TEXT NOT NULL DEFAULT 'simulated',
        sync_url TEXT,
        sync_method TEXT DEFAULT 'GET',
        sync_headers TEXT,
        sync_mapping TEXT,
        activate_url TEXT,
        activate_method TEXT DEFAULT 'POST',
        activate_headers TEXT,
        webhook_secret TEXT,
        status TEXT DEFAULT 'active',
        updated_at TEXT
      );
    `);

    const body = await request.json();
    const { 
      id, name, mode, syncUrl, syncMethod, syncHeaders, syncMapping, 
      activateUrl, activateMethod, activateHeaders, webhookSecret, status 
    } = body;

    if (!id || !name) {
      return NextResponse.json({ error: "Mã và Tên nhà mạng là bắt buộc." }, { status: 400 });
    }

    const carrierId = id.toLowerCase().trim();
    const timestamp = new Date().toISOString();

    await db.execute(sql`
      INSERT INTO carrier_integrations (
        id, name, mode, sync_url, sync_method, sync_headers, sync_mapping, 
        activate_url, activate_method, activate_headers, webhook_secret, status, updated_at
      )
      VALUES (
        ${carrierId}, 
        ${name}, 
        ${mode || 'simulated'}, 
        ${syncUrl || null}, 
        ${syncMethod || 'GET'}, 
        ${syncHeaders || '{}'}, 
        ${syncMapping || '{}'}, 
        ${activateUrl || null}, 
        ${activateMethod || 'POST'}, 
        ${activateHeaders || '{}'}, 
        ${webhookSecret || null}, 
        ${status || 'active'}, 
        ${timestamp}
      )
      ON CONFLICT (id) DO UPDATE SET 
        name = EXCLUDED.name,
        mode = EXCLUDED.mode,
        sync_url = EXCLUDED.sync_url,
        sync_method = EXCLUDED.sync_method,
        sync_headers = EXCLUDED.sync_headers,
        sync_mapping = EXCLUDED.sync_mapping,
        activate_url = EXCLUDED.activate_url,
        activate_method = EXCLUDED.activate_method,
        activate_headers = EXCLUDED.activate_headers,
        webhook_secret = EXCLUDED.webhook_secret,
        status = EXCLUDED.status,
        updated_at = EXCLUDED.updated_at;
    `);

    return NextResponse.json({ success: true, message: "Đã lưu cấu hình tích hợp nhà mạng thành công." });
  } catch (err: any) {
    return NextResponse.json({ error: "Lỗi lưu cấu hình: " + err.message }, { status: 500 });
  }
}
