/**
 * Service de autenticação (AUTH-3):
 * - Senha em texto puro JAMAIS toca o banco (argon2.hash antes do INSERT).
 * - Login sempre devolve mensagem genérica em 401 (anti-enumeração).
 * - JWT carrega apenas { id, name, role } e usa segredo exclusivo do .env (OP-2).
 */
import argon2 from "argon2";
import jwt, { type SignOptions } from "jsonwebtoken";
import { ConflictError, UnauthorizedError } from "../errors/HttpError";
import { usersRepository } from "../repositories";
import type { LoginInput, RegisterInput } from "../validation/auth.schemas";

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error("JWT_SECRET não configurado no .env.");
  }
  return secret;
}

export async function registerUser(input: RegisterInput) {
  const existing = await usersRepository.findByEmail(input.email);
  if (existing) {
    throw new ConflictError("Já existe um usuário cadastrado com este e-mail.");
  }

  const passwordHash = await argon2.hash(input.password);

  return usersRepository.create({
    name: input.name,
    email: input.email,
    passwordHash,
    role: input.role,
  });
}

export async function loginUser(input: LoginInput) {
  const user = await usersRepository.findByEmail(input.email);

  const valid = user ? await argon2.verify(user.passwordHash, input.password) : false;
  if (!user || !valid) {
    // Nunca revela se o erro foi no e-mail ou na senha (OWASP A07 / ATAQUE 5).
    throw new UnauthorizedError("Credenciais inválidas.");
  }

  const payload = {
    id: user.id,
    name: user.name,
    role: user.role,
  };

  const expiresIn = (process.env.JWT_EXPIRES_IN ?? "15m") as SignOptions["expiresIn"];
  const token = jwt.sign(payload, getJwtSecret(), { expiresIn });

  return {
    token,
    user: payload,
  };
}
