import { prisma } from "./prisma.client";

export type UserRole = "admin" | "profissional" | "recepcao";

export type UserRecord = {
  id: number;
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
};

export type UserPublicJson = {
  id: number;
  name: string;
  email: string;
  role: UserRole;
};

export type CreateUserRecordInput = {
  name: string;
  email: string;
  passwordHash: string;
  role: UserRole;
};

/** PORT de persistência de usuários. */
export interface UsersRepository {
  findByEmail(email: string): Promise<UserRecord | null>;
  findById(id: number): Promise<UserRecord | null>;
  create(input: CreateUserRecordInput): Promise<UserPublicJson>;
}

/** ADAPTER Prisma para UsersRepository. */
export class PrismaUsersRepository implements UsersRepository {
  async findByEmail(email: string): Promise<UserRecord | null> {
    const row = await prisma.user.findUnique({ where: { email } });
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.passwordHash,
      role: row.role as UserRole,
    };
  }

  async findById(id: number): Promise<UserRecord | null> {
    const row = await prisma.user.findUnique({ where: { id } });
    if (!row) return null;
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      passwordHash: row.passwordHash,
      role: row.role as UserRole,
    };
  }

  async create(input: CreateUserRecordInput): Promise<UserPublicJson> {
    const row = await prisma.user.create({
      data: {
        name: input.name,
        email: input.email,
        passwordHash: input.passwordHash,
        role: input.role,
      },
    });
    return {
      id: row.id,
      name: row.name,
      email: row.email,
      role: row.role as UserRole,
    };
  }
}
