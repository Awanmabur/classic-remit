import { Router } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../../config/prisma";
import { asyncHandler } from "../../utils/asyncHandler";
import { AppError, UnauthorizedError } from "../../utils/errors";
import { signToken } from "../../utils/jwt";
import { recordAudit } from "../../utils/audit";
import { requireAuth } from "../../middleware/auth";
import { Role } from "../../types";

const router = Router();

const registerSchema = z.object({
  fullName: z.string().min(2),
  email: z.string().email(),
  phone: z.string().optional(),
  password: z.string().min(8),
  countryOfResidence: z.string().optional(),
});

router.post(
  "/register",
  asyncHandler(async (req, res) => {
    const input = registerSchema.parse(req.body);

    const existing = await prisma.user.findUnique({ where: { email: input.email } });
    if (existing) {
      throw new AppError("An account with this email already exists", 409);
    }

    const passwordHash = await bcrypt.hash(input.password, 10);
    const user = await prisma.user.create({
      data: {
        fullName: input.fullName,
        email: input.email,
        phone: input.phone,
        passwordHash,
        countryOfResidence: input.countryOfResidence,
        role: "SENDER",
      },
    });

    await recordAudit({ actorId: user.id, action: "USER_REGISTERED" });

    const token = signToken({ sub: user.id, role: user.role as Role, email: user.email });
    res.status(201).json({ token, user: sanitizeUser(user) });
  }),
);

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

router.post(
  "/login",
  asyncHandler(async (req, res) => {
    const input = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email: input.email } });
    if (!user) throw new UnauthorizedError("Invalid email or password");

    const valid = await bcrypt.compare(input.password, user.passwordHash);
    if (!valid) throw new UnauthorizedError("Invalid email or password");
    if (user.isBlocked) throw new UnauthorizedError("This account has been blocked");

    const token = signToken({ sub: user.id, role: user.role as Role, email: user.email });
    await recordAudit({ actorId: user.id, action: "USER_LOGIN" });
    res.json({ token, user: sanitizeUser(user) });
  }),
);

router.get(
  "/me",
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await prisma.user.findUnique({ where: { id: req.user!.sub } });
    if (!user) throw new UnauthorizedError();
    res.json({ user: sanitizeUser(user) });
  }),
);

function sanitizeUser(user: {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: string;
  kycStatus: string;
  countryOfResidence: string | null;
}) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    kycStatus: user.kycStatus,
    countryOfResidence: user.countryOfResidence,
  };
}

export default router;
