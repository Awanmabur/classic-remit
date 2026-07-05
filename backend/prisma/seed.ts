import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function hash(password: string) {
  return bcrypt.hash(password, 10);
}

async function main() {
  console.log("Seeding countries...");
  const countries: Array<{
    code: string;
    name: string;
    currency: string;
    isSendSide?: boolean;
    isReceiveSide?: boolean;
  }> = [
    { code: "US", name: "United States", currency: "USD", isSendSide: true },
    { code: "GB", name: "United Kingdom", currency: "GBP", isSendSide: true },
    { code: "DE", name: "Germany", currency: "EUR", isSendSide: true },
    { code: "CA", name: "Canada", currency: "CAD", isSendSide: true },
    { code: "AE", name: "United Arab Emirates", currency: "AED", isSendSide: true },
    { code: "UG", name: "Uganda", currency: "UGX", isReceiveSide: true },
    { code: "KE", name: "Kenya", currency: "KES", isReceiveSide: true },
    { code: "TZ", name: "Tanzania", currency: "TZS", isReceiveSide: true },
    { code: "RW", name: "Rwanda", currency: "RWF", isReceiveSide: true },
    { code: "BI", name: "Burundi", currency: "BIF", isReceiveSide: true },
    { code: "SS", name: "South Sudan", currency: "SSP", isReceiveSide: true },
  ];

  for (const country of countries) {
    await prisma.country.upsert({
      where: { code: country.code },
      create: { ...country, active: true },
      update: { ...country, active: true },
    });
  }

  console.log("Seeding exchange rates...");
  const sendCurrencies = ["USD", "GBP", "EUR", "CAD", "AED"];
  const baseUsdRates: Record<string, number> = {
    UGX: 3850,
    KES: 129,
    TZS: 2610,
    RWF: 1380,
    BIF: 2880,
    SSP: 1300,
  };
  const fxToUsd: Record<string, number> = { USD: 1, GBP: 1.27, EUR: 1.09, CAD: 0.73, AED: 0.27 };

  for (const from of sendCurrencies) {
    for (const [to, usdRate] of Object.entries(baseUsdRates)) {
      const rate = Math.round(usdRate * fxToUsd[from] * 100) / 100;
      await prisma.exchangeRate.upsert({
        where: { fromCurrency_toCurrency: { fromCurrency: from, toCurrency: to } },
        create: { fromCurrency: from, toCurrency: to, rate, marginPercent: 1.5 },
        update: { rate, marginPercent: 1.5 },
      });
    }
  }

  console.log("Seeding fee configs...");
  const feeCountries = ["UG", "KE", "TZ", "RW", "BI", "SS"];
  for (const code of feeCountries) {
    await prisma.feeConfig.upsert({
      where: { receiveCountry: code },
      create: {
        receiveCountry: code,
        fixedFee: 3.5,
        percentFee: 1.5,
        minAmount: 10,
        maxAmount: 5000,
      },
      update: {},
    });
  }

  console.log("Seeding demo users...");
  const superAdmin = await prisma.user.upsert({
    where: { email: "superadmin@classicremit.example" },
    create: {
      email: "superadmin@classicremit.example",
      fullName: "Classic Remit Super Admin",
      passwordHash: await hash("SuperAdmin123!"),
      role: "SUPER_ADMIN",
      kycStatus: "VERIFIED",
    },
    update: {},
  });

  await prisma.user.upsert({
    where: { email: "admin@classicremit.example" },
    create: {
      email: "admin@classicremit.example",
      fullName: "Ops Admin",
      passwordHash: await hash("AdminPass123!"),
      role: "ADMIN",
      kycStatus: "VERIFIED",
    },
    update: {},
  });

  await prisma.user.upsert({
    where: { email: "compliance@classicremit.example" },
    create: {
      email: "compliance@classicremit.example",
      fullName: "Compliance Officer",
      passwordHash: await hash("CompliancePass123!"),
      role: "COMPLIANCE",
      kycStatus: "VERIFIED",
    },
    update: {},
  });

  const sender = await prisma.user.upsert({
    where: { email: "sender@example.com" },
    create: {
      email: "sender@example.com",
      fullName: "Demo Sender",
      phone: "+14155550100",
      passwordHash: await hash("SenderPass123!"),
      role: "SENDER",
      countryOfResidence: "US",
      kycStatus: "VERIFIED",
    },
    update: {},
  });

  console.log("Seeding demo agents...");
  const agentDefs = [
    { email: "agent.kampala@classicremit.example", name: "Kampala Road Agent", country: "UG", city: "Kampala", branchName: "Kampala Road Branch", hours: "8:00 AM - 7:00 PM" },
    { email: "agent.gulu@classicremit.example", name: "Gulu Main Agent", country: "UG", city: "Gulu", branchName: "Gulu Main Agent", hours: "8:30 AM - 6:00 PM" },
    { email: "agent.nairobi@classicremit.example", name: "Eastleigh Pickup Desk", country: "KE", city: "Nairobi", branchName: "Eastleigh Pickup Desk", hours: "8:00 AM - 7:00 PM" },
  ];

  for (const def of agentDefs) {
    const user = await prisma.user.upsert({
      where: { email: def.email },
      create: {
        email: def.email,
        fullName: def.name,
        phone: "+256700000000",
        passwordHash: await hash("AgentPass123!"),
        role: "AGENT",
        kycStatus: "VERIFIED",
      },
      update: {},
    });

    await prisma.agent.upsert({
      where: { userId: user.id },
      create: {
        userId: user.id,
        branchName: def.branchName,
        country: def.country,
        city: def.city,
        hours: def.hours,
        status: "ACTIVE",
        floatBalance: 5_000_000,
        commissionFixed: 0.5,
        commissionPercent: 0.3,
      },
      update: {},
    });
  }

  console.log("Seed complete.");
  console.log("---------------------------------------------");
  console.log("Super Admin: superadmin@classicremit.example / SuperAdmin123!");
  console.log("Admin:       admin@classicremit.example / AdminPass123!");
  console.log("Compliance:  compliance@classicremit.example / CompliancePass123!");
  console.log("Sender:      sender@example.com / SenderPass123!");
  console.log("Agents:      agent.kampala@classicremit.example / AgentPass123! (and gulu/nairobi)");
  console.log("---------------------------------------------");
  console.log(`Super admin id: ${superAdmin.id}, sender id: ${sender.id}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
