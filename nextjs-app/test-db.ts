import dotenv from "dotenv";
dotenv.config();

import { db } from "./src/db";
import { sims } from "./src/db/schema";
import { eq, and, or, like } from "drizzle-orm";

async function run() {
  try {
    console.log("Checking DB connection with SQL_HOST =", process.env.SQL_HOST);
    const result = await db.select().from(sims).where(eq(sims.status, "Còn hàng")).limit(5);
    console.log("Query succeeded! Found:", result.length, "sims");
  } catch (err: any) {
    console.error("Database query failed:", err);
  }
}

run();
