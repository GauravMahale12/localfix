import { Router } from "express";
import { z } from "zod";
import { authenticate, requireRole } from "../../middleware/auth.js";
import { documentKeySchema, documentTypeByKey } from "../providers/provider.schemas.js";
import * as adminService from "./admin.service.js";

export const adminRouter = Router();

adminRouter.use(authenticate, requireRole("ADMIN"));

const idSchema = z.string().uuid();
const reasonSchema = z.object({ reason: z.string().trim().min(5).max(300) });
const statusSchema = z.object({
  status: z
    .enum(["PENDING", "DOCUMENTS_SUBMITTED", "VERIFIED", "REJECTED", "SUSPENDED"])
    .default("DOCUMENTS_SUBMITTED"),
});

adminRouter.get("/providers", async (req, res) => {
  const { status } = statusSchema.parse(req.query);
  res.json({ providers: await adminService.listProviders(status) });
});

adminRouter.get("/providers/:id/documents/:type/url", async (req, res) => {
  const id = idSchema.parse(req.params.id);
  const key = documentKeySchema.parse(req.params.type);
  res.json(await adminService.getDocumentUrl(id, documentTypeByKey[key]));
});

adminRouter.post("/providers/:id/verify", async (req, res) => {
  await adminService.verifyProvider(idSchema.parse(req.params.id), req.user!.id);
  res.json({ status: "VERIFIED" });
});

adminRouter.post("/providers/:id/reject", async (req, res) => {
  const { reason } = reasonSchema.parse(req.body);
  await adminService.rejectProvider(idSchema.parse(req.params.id), req.user!.id, reason);
  res.json({ status: "REJECTED" });
});

adminRouter.post("/providers/:id/suspend", async (req, res) => {
  const { reason } = reasonSchema.parse(req.body);
  await adminService.suspendProvider(idSchema.parse(req.params.id), req.user!.id, reason);
  res.json({ status: "SUSPENDED" });
});