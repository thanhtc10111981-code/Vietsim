import { db } from "@/db";
import { systemConfigs } from "@/db/schema";
import { eq } from "drizzle-orm";
import fs from "fs";
import path from "path";

const DEFAULTS = {
  gemini_api_key: "",
  vietqr_enabled: true,
  vietqr_bank: "MB BANK",
  vietqr_account: "1903.8888.8888",
  vietqr_owner: "CONG TY CỔ PHẦN ĐẠI LÝ SIM VIET NAM",
  momo_enabled: true,
  momo_phone: "0988.888.888",
  momo_owner: "NGUYEN VAN ADMIN",
  vnpay_enabled: true,
  vnpay_terminal_id: "VNPAY001",
  vnpay_secret_key: "SEC_ABC123XYZ",
  api_partner_sync_stock_url: "https://api.partner.telecom/v3/stock/sync",
  api_partner_sync_stock_key: "PARTNER_STOCK_KEY_XYZ_999",
  api_partner_activation_url: "https://api.carrier-connect.net/v2/sim/kit-connect",
  api_partner_activation_key: "CARRIER_JWT_SECRET_8888",
  api_payment_webhook_momo_url: "https://kho-sim.vn/api/webhook/payments/momo",
  api_payment_webhook_vnpay_url: "https://kho-sim.vn/api/webhook/payments/vnpay",
  api_payment_webhook_vietqr_url: "https://kho-sim.vn/api/webhook/payments/vietqr",
  sync_schedule_enabled: true,
  sync_schedule_period: "daily",
  sync_schedule_hour: "02",
  sync_last_run: null,
  sync_scraper_target: "https://simthanglong.vn/sim-gia-re",
  sync_scraper_sim_count: "25",
  api_sync_schedule_enabled: true,
  api_sync_schedule_period: "daily",
  api_sync_schedule_hour: "02",
  api_sync_last_run: null,
  api_sync_last_run_logs: [],
  api_sync_last_run_result: null,
  enable_auto_activation: true,
  sandbox_simulate_activation_failure: false
};

const SECRETS_FILE_PATH = path.join(process.cwd(), "secrets_config.json");

// In-memory cache for fast reads
let cache: any = null;

export async function readSecrets(): Promise<any> {
  if (cache) return cache;

  const hasDbEnv = process.env.SQL_HOST && process.env.SQL_USER && process.env.SQL_PASSWORD;

  // 1. Read from file if exists
  let fileData: any = null;
  if (fs.existsSync(SECRETS_FILE_PATH)) {
    try {
      fileData = JSON.parse(fs.readFileSync(SECRETS_FILE_PATH, "utf-8"));
    } catch (e) {
      console.error("[Secrets Utility] Error parsing local config file:", e);
    }
  }

  // 2. Read from DB if env exists
  let dbData: any = null;
  let dbQuerySucceeded = false;
  if (hasDbEnv) {
    try {
      const dbRes = await db.select().from(systemConfigs).where(eq(systemConfigs.key, "secrets_config")).limit(1);
      dbQuerySucceeded = true;
      if (dbRes.length > 0) {
        try {
          dbData = JSON.parse(dbRes[0].value);
        } catch (e) {
          console.error("[Secrets Utility] Error parsing DB config:", e);
        }
      }
    } catch (err) {
      console.error("[Secrets Utility] Database query error:", err);
    }
  }

  // 3. Reconcile
  let resolvedConfig = { ...DEFAULTS };

  if (fileData && dbData) {
    const fileTime = fileData.last_updated_at || 0;
    const dbTime = dbData.last_updated_at || 0;

    if (fileTime > dbTime) {
      // Local file is newer! Use it and sync to DB
      resolvedConfig = { ...DEFAULTS, ...fileData };
      console.log(`[Secrets Utility] Local file config is newer (${fileTime} > ${dbTime}). Syncing to DB.`);
      db.insert(systemConfigs)
        .values({ key: "secrets_config", value: JSON.stringify(resolvedConfig) })
        .onConflictDoUpdate({ target: systemConfigs.key, set: { value: JSON.stringify(resolvedConfig) } })
        .catch(e => console.error("[Secrets Utility] Background sync to DB failed:", e));
    } else if (dbTime > fileTime) {
      // DB is newer! Use it and sync to local file
      resolvedConfig = { ...DEFAULTS, ...dbData };
      console.log(`[Secrets Utility] DB config is newer (${dbTime} > ${fileTime}). Syncing to local file.`);
      try {
        fs.writeFileSync(SECRETS_FILE_PATH, JSON.stringify(resolvedConfig, null, 2), "utf-8");
      } catch (e) {
        console.error("[Secrets Utility] Background sync to file failed:", e);
      }
    } else {
      // Equal or no timestamps
      resolvedConfig = { ...DEFAULTS, ...dbData }; // default to DB data
    }
  } else if (fileData) {
    // Only file data exists
    resolvedConfig = { ...DEFAULTS, ...fileData };
    if (hasDbEnv && dbQuerySucceeded) {
      // DB has no record but we connected, let's migrate file to DB
      console.log("[Secrets Utility] Migrating file config to DB.");
      db.insert(systemConfigs)
        .values({ key: "secrets_config", value: JSON.stringify(resolvedConfig) })
        .onConflictDoUpdate({ target: systemConfigs.key, set: { value: JSON.stringify(resolvedConfig) } })
        .catch(e => console.error("[Secrets Utility] Migrating file to DB failed:", e));
    }
  } else if (dbData) {
    // Only DB data exists
    resolvedConfig = { ...DEFAULTS, ...dbData };
    // Save backup to file
    try {
      fs.writeFileSync(SECRETS_FILE_PATH, JSON.stringify(resolvedConfig, null, 2), "utf-8");
    } catch (e) {
      console.error("[Secrets Utility] Failed to backup DB config to local file:", e);
    }
  } else {
    // Neither exists
    resolvedConfig = { ...DEFAULTS };
    // Create initial local file
    try {
      fs.writeFileSync(SECRETS_FILE_PATH, JSON.stringify(resolvedConfig, null, 2), "utf-8");
    } catch (e) {}
    if (hasDbEnv && dbQuerySucceeded) {
      db.insert(systemConfigs)
        .values({ key: "secrets_config", value: JSON.stringify(resolvedConfig) })
        .onConflictDoUpdate({ target: systemConfigs.key, set: { value: JSON.stringify(resolvedConfig) } })
        .catch(e => {});
    }
  }

  cache = resolvedConfig;
  return cache;
}

export async function writeSecrets(data: any): Promise<{ fileSaved: boolean; dbSaved: boolean; dbError: string | null }> {
  // Always attach timestamp
  const updatedData = {
    ...data,
    last_updated_at: Date.now()
  };

  cache = updatedData;

  let fileSaved = false;
  let dbSaved = false;
  let dbError: string | null = null;

  // 1. Write to local file first (immediate local persistence)
  try {
    fs.writeFileSync(SECRETS_FILE_PATH, JSON.stringify(updatedData, null, 2), "utf-8");
    fileSaved = true;
  } catch (err: any) {
    console.error("[Secrets Utility] Error writing local file backup:", err);
  }

  // 2. Write to DB if possible
  const hasDbEnv = process.env.SQL_HOST && process.env.SQL_USER && process.env.SQL_PASSWORD;
  if (!hasDbEnv) {
    console.log("[Secrets Utility] Saved updated config to local file (No DB environment configured).");
    return { fileSaved, dbSaved, dbError: "No database environment configured." };
  }

  try {
    await db.insert(systemConfigs)
      .values({ key: "secrets_config", value: JSON.stringify(updatedData) })
      .onConflictDoUpdate({ target: systemConfigs.key, set: { value: JSON.stringify(updatedData) } });
    console.log("[Secrets Utility] Saved updated config to database successfully.");
    dbSaved = true;
  } catch (err: any) {
    console.error("[Secrets Utility] Error saving config to database. Will sync automatically when DB re-connects:", err);
    dbError = err?.message || String(err);
  }

  return { fileSaved, dbSaved, dbError };
}
