import { PrismaClient } from "@prisma/client";

/**
 * Instância única do PrismaClient confinada em src/repositories/
 * (regra ARQ-6: apenas repositories importam drivers de banco).
 */
export const prisma = new PrismaClient();
