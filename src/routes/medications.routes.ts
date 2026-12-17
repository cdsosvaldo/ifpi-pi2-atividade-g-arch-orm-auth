/**
 * Rotas de MedicationRequest — Matriz de Permissões (AUTH-7):
 * - Ver prescrições: admin, profissional (recepcao -> 403, sem token -> 401)
 * - Prescrever: somente profissional (admin/recepcao -> 403, sem token -> 401)
 *   + regra fina de autoria no service (AUTH-8).
 */
import { Router } from "express";
import * as medicationsController from "../controllers/medications.controller";
import { requireAuth, requireRole } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { createMedicationSchema } from "../validation/medications.schemas";

export const medicationsRouter = Router({ mergeParams: true });

medicationsRouter.get(
  "/",
  requireAuth,
  requireRole("admin", "profissional"),
  medicationsController.listByEncounter,
);
medicationsRouter.post(
  "/",
  requireAuth,
  requireRole("profissional"),
  validate(createMedicationSchema),
  medicationsController.create,
);
