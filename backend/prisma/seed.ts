import "dotenv/config";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const services = [
  { name: "Electrician", slug: "electrician", description: "Wiring, switches, fans, lights and electrical repairs" },
  { name: "Plumber", slug: "plumber", description: "Leaks, taps, pipes, drains and bathroom fittings" },
  { name: "Carpenter", slug: "carpenter", description: "Furniture, doors, repairs and woodwork" },
  { name: "AC Repair", slug: "ac-repair", description: "AC servicing, gas refill, installation and repair" },
  { name: "Appliance Repair", slug: "appliance-repair", description: "Washing machine, fridge, microwave and other appliances" },
];

async function main() {
  for (const s of services) {
    await prisma.service.upsert({
      where: { slug: s.slug },
      update: { name: s.name, description: s.description },
      create: s,
    });
  }
  console.log(`Seeded ${services.length} services`);

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail) {
    console.log("ADMIN_EMAIL not set, skipping admin creation");
    return;
  }
  await prisma.user.upsert({
    where: { email: adminEmail },
    update: { role: "ADMIN" },
    create: { name: "Admin", email: adminEmail, role: "ADMIN" },
  });
  console.log(`Admin ready: ${adminEmail}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());