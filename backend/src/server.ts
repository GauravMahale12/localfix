import express from "express";
import cors from "cors";
import helmet from "helmet";
import { env } from "./config/env.js";
import { errorHandler, notFound } from "./middleware/errorHandler.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { servicesRouter } from "./modules/services/services.routes.js";
import { providerRouter } from "./modules/providers/provider.routes.js";
import { adminRouter } from "./modules/admin/admin.routes.js";
import { searchRouter } from "./modules/search/search.routes.js";
import { addressRouter } from "./modules/customers/address.routes.js";
import { customerBookingRouter, providerBookingRouter } from "./modules/bookings/booking.routes.js";
import { paymentRouter } from "./modules/payments/payment.routes.js";
import { reviewRouter } from "./modules/reviews/review.routes.js";

const app = express();


app.set("trust proxy", 1);

app.use(helmet());
app.use(cors({ origin: env.CLIENT_URL.split(",").map((s) => s.trim()) }));
app.use(express.json({ limit: "100kb" }));

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", time: new Date().toISOString() });
});

app.use("/api/auth", authRouter);
app.use("/api/services", servicesRouter);
app.use("/api/providers/me/bookings", providerBookingRouter); // must come before /api/providers
app.use("/api/providers", providerRouter);
app.use("/api/admin", adminRouter);
app.use("/api/search", searchRouter);
app.use("/api/customers/me/addresses", addressRouter);
app.use("/api/bookings", customerBookingRouter);
app.use("/api/payments", paymentRouter);
app.use("/api/reviews", reviewRouter);

app.use(notFound);
app.use(errorHandler); // must stay last

app.listen(env.PORT, () => console.log(`API running on http://localhost:${env.PORT}`));