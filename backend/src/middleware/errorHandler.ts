import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";

export class AppError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export function notFound(_req: Request, res: Response) {
  res.status(404).json({ error: "Route not found" });
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof ZodError) {
    return res.status(400).json({
      error: "Validation failed",
      details: err.issues.map((i) => ({
        field: i.path.join("."),
        message: i.message,
      })),
    });
  }

  if (err instanceof AppError) {
    return res.status(err.status).json({ error: err.message });
  }

  if (err instanceof Error && err.name === "MulterError") {
    const tooBig = (err as any).code === "LIMIT_FILE_SIZE";
    return res
      .status(400)
      .json({ error: tooBig ? "File is too large (maximum 5 MB)" : "File upload failed" });
  }

  if (typeof err === "object" && err !== null && (err as any).type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON in request body" });
  }

  // Prisma unique-constraint violation (e.g. duplicate email/phone)
  if (typeof err === "object" && err !== null && (err as any).code === "P2002") {
    return res.status(409).json({ error: "A record with this value already exists" });
  }

  console.error(err);
  res.status(500).json({ error: "Something went wrong" });
}