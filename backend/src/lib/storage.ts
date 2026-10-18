import { createClient } from "@supabase/supabase-js";
import { env } from "../config/env.js";
import { AppError } from "../middleware/errorHandler.js";

const supabase = createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const bucket = supabase.storage.from(env.SUPABASE_BUCKET);

// Look at the file's real first bytes instead of trusting the name or the browser's claim
export function detectFileType(buf: Buffer): "image/jpeg" | "image/png" | "application/pdf" | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (
    buf.length >= 8 &&
    buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  ) {
    return "image/png";
  }
  if (buf.length >= 5 && buf.subarray(0, 5).toString("latin1") === "%PDF-") return "application/pdf";
  return null;
}

export async function uploadPrivateFile(path: string, data: Buffer, contentType: string) {
  const { error } = await bucket.upload(path, data, { contentType, upsert: true });
  if (error) {
    console.error("Storage upload failed:", error.message);
    throw new AppError(502, "Could not store the file. Please try again");
  }
}

// A temporary link (5 minutes) for an Admin to view a private file
export async function createViewUrl(path: string, seconds = 300) {
  const { data, error } = await bucket.createSignedUrl(path, seconds);
  if (error || !data) throw new AppError(404, "File not found");
  return data.signedUrl;
}