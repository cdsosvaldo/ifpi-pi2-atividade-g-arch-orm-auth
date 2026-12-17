/**
 * ============================================================
 * TRILHA AUTH — o guarda na porta (Adapter de Entrada)
 * ------------------------------------------------------------
 * requireAuth: autenticação (401 — "não sei QUEM você é").
 * requireRole: autorização por papel (403 — "sei quem é, NÃO PODE").
 * Regras finas de domínio (como autoria do atendimento) moram no Service.
 * ============================================================
 */
import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { ForbiddenError, UnauthorizedError } from "../errors/HttpError";

export type UserRole = "admin" | "profissional" | "recepcao";

/** O que o token comprova sobre quem chamou. */
export type AuthenticatedUser = {
  id: number;
  name: string;
  role: UserRole;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

const VALID_ROLES = new Set<string>(["admin", "profissional", "recepcao"]);

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET não configurado no .env.");
  }
  return secret;
}

/** AUTH-5: valida Bearer token JWT e popula request.user. */
export function requireAuth(request: Request, _response: Response, next: NextFunction) {
  const header = request.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    throw new UnauthorizedError("Token de autenticação ausente ou inválido.");
  }

  const token = header.slice("Bearer ".length).trim();
  if (!token) {
    throw new UnauthorizedError("Token de autenticação ausente ou inválido.");
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    if (
      typeof decoded !== "object" ||
      decoded === null ||
      typeof decoded.id !== "number" ||
      typeof decoded.name !== "string" ||
      typeof decoded.role !== "string" ||
      !VALID_ROLES.has(decoded.role)
    ) {
      throw new UnauthorizedError("Token inválido.");
    }

    request.user = {
      id: decoded.id,
      name: decoded.name,
      role: decoded.role as UserRole,
    };
    next();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      throw error;
    }
    throw new UnauthorizedError("Token inválido ou expirado.");
  }
}

/** AUTH-6: restringe a rota aos papéis permitidos pela matriz (403). */
export function requireRole(...allowedRoles: UserRole[]) {
  return (request: Request, _response: Response, next: NextFunction) => {
    if (!request.user) {
      throw new UnauthorizedError("Autenticação obrigatória.");
    }
    if (!allowedRoles.includes(request.user.role)) {
      throw new ForbiddenError("Seu papel não tem permissão para esta operação.");
    }
    next();
  };
}
