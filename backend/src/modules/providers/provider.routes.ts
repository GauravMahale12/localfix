import { Router } from "express";
import multer from "multer";
import rateLimit from "express-rate-limit";
import { authenticate, requireRole } from "../../middleware/auth.js";
import {
  availabilitySchema,
  documentKeySchema,
  documentTypeByKey,
  profileSchema,
  providerServicesSchema,
} from "./provider.schemas.js";
import * as providerService from "./provider.service.js";

export const providerRouter = Router();

// Files are held in memory, checked, then sent to private storage. Max 5 MB, one file.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
});

const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: "Too many uploads, please try again later" },
});

providerRouter.use(authenticate, requireRole("PROVIDER"));

providerRouter.get("/me", async (req, res) => {
  res.json({ profile: await providerService.getMyProfile(req.user!.id) });
});

providerRouter.put("/me/profile", async (req, res) => {
  const input = profileSchema.parse(req.body);
  res.json({ profile: await providerService.saveProfile(req.user!.id, input) });
});

providerRouter.put("/me/services", async (req, res) => {
  const input = providerServicesSchema.parse(req.body);
  res.json({ services: await providerService.setServices(req.user!.id, input) });
});

providerRouter.put("/me/availability", async (req, res) => {
  const input = availabilitySchema.parse(req.body);
  res.json({ hours: await providerService.setAvailability(req.user!.id, input) });
});

providerRouter.post("/me/documents/:type", uploadLimiter, upload.single("file"), async (req, res) => {
  const key = documentKeySchema.parse(req.params.type);
  const result = await providerService.uploadDocument(req.user!.id, documentTypeByKey[key], req.file);
  res.status(201).json({ document: result });
});

providerRouter.post("/me/submit", async (req, res) => {
  res.json(await providerService.submitForReview(req.user!.id));
});