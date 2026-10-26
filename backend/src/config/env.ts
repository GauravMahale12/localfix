import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  PORT: z.coerce.number().default(4000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  CLIENT_URL: z.string().min(1),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),

  // Email (optional: without it, OTPs print in the terminal)
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().default(587),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().optional(),

  // Email over HTTPS (works on hosts that block SMTP)
  BREVO_API_KEY: z.string().optional(),
  MAIL_FROM_EMAIL: z.string().email().optional(),
  MAIL_FROM_NAME: z.string().default("LocalFix"),

  // Private file storage
  SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_KEY: z.string().min(20),
  SUPABASE_BUCKET: z.string().min(1),

  // Online payments (optional: cash works without them)
  RAZORPAY_KEY_ID: z.string().optional(),
  RAZORPAY_KEY_SECRET: z.string().optional(),

  // Launch area (defaults = Nashik, 25 km around the city centre)
  LAUNCH_AREA_NAME: z.string().default("Nashik"),
  LAUNCH_CENTER_LAT: z.coerce.number().default(19.9975),
  LAUNCH_CENTER_LNG: z.coerce.number().default(73.7898),
  LAUNCH_RADIUS_KM: z.coerce.number().default(25),
    // How early a provider may start a job. Keep 60 in real use; raise it only for testing
    BOOKING_EARLY_START_MIN: z.coerce.number().int().min(0).default(60),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid environment variables:");
  for (const issue of parsed.error.issues) {
    console.error(` - ${issue.path.join(".")}: ${issue.message}`);
  }
  process.exit(1);
}

export const env = parsed.data;