import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const id = process.argv[2];

if (!id) {
  console.log("Usage: npx tsx prisma/movebooking.ts <bookingId>");
} else {
  await prisma.booking.update({
    where: { id },
    data: {
      scheduledStart: new Date(),
      scheduledEnd: new Date(Date.now() + 2 * 60 * 60 * 1000),
    },
  });
  console.log("Booking time moved to now");
}
await prisma.$disconnect();