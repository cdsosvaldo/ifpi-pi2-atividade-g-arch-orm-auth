/**
 * Schemas de autenticação (AUTH-4).
 *
 * Nota de segurança: `registerSchema` exige mínimo de 8 caracteres para
 * a senha, mas `loginSchema` NÃO rejeita senha curta com 400 — senhas
 * incorretas passam ao service e recebem 401 genérico ("Credenciais
 * inválidas.") para não vazar política de senha nem diferenciar erros.
 */
import { z } from "zod";

export const registerSchema = z.object({
  name: z
    .string({ error: "O campo 'name' é obrigatório." })
    .trim()
    .min(1, "O campo 'name' não pode ser vazio."),
  email: z
    .email("Informe um e-mail válido.")
    .trim()
    .toLowerCase(),
  password: z
    .string({ error: "O campo 'password' é obrigatório." })
    .min(8, "A senha deve ter no mínimo 8 caracteres."),
  role: z.enum(["admin", "profissional", "recepcao"], {
    error: "O campo 'role' deve ser admin, profissional ou recepcao.",
  }),
});

export const loginSchema = z.object({
  email: z
    .email("Informe um e-mail válido.")
    .trim()
    .toLowerCase(),
  password: z
    .string({ error: "O campo 'password' é obrigatório." })
    .min(1, "O campo 'password' é obrigatório."),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
