import "server-only";
import { sqlOne } from "./db";

/** True when the database answers a trivial query. */
export async function databaseReachable(): Promise<boolean> {
  try {
    await sqlOne("SELECT 1");
    return true;
  } catch {
    return false;
  }
}
