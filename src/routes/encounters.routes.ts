/**
 * Rotas de Encounter — Matriz de Permissões (AUTH-7):
 * - Ver atendimentos: admin, profissional, recepcao (sem token -> 401)
 * - Registrar atendimento: admin, profissional (recepcao -> 403, sem token -> 401)
 */
import { Router } from "express";
import * as encountersController from "../controllers/encounters.controller";
import { requireAuth, requireRole } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { createEncounterSchema } from "../validation/encounters.schemas";

export const encountersRouter = Router({ mergeParams: true });

encountersRouter.get(
  "/",
  requireAuth,
  requireRole("admin", "profissional", "recepcao"),
  encountersController.listByPatient,
);
encountersRouter.post(
  "/",
  requireAuth,
  requireRole("admin", "profissional"),
  validate(createEncounterSchema),
  encountersController.create,
);
