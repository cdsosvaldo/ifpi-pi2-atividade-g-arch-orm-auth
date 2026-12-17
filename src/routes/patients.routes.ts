/**
 * Rotas de Patient — protegidas conforme a Matriz de Permissões (AUTH-7):
 * admin, profissional e recepcao podem listar, ver, criar e enviar foto;
 * sem token -> 401.
 */
import { Router } from "express";
import * as patientsController from "../controllers/patients.controller";
import { requireAuth, requireRole } from "../middlewares/auth";
import { validate } from "../middlewares/validate";
import { uploadPhoto } from "../middlewares/upload";
import { createPatientSchema } from "../validation/patients.schemas";

export const patientsRouter = Router();

const ALL_ROLES = requireRole("admin", "profissional", "recepcao");

patientsRouter.get("/", requireAuth, ALL_ROLES, patientsController.list);
patientsRouter.get("/:id", requireAuth, ALL_ROLES, patientsController.getById);
patientsRouter.post("/", requireAuth, ALL_ROLES, validate(createPatientSchema), patientsController.create);
patientsRouter.post("/:id/photo", requireAuth, ALL_ROLES, uploadPhoto.single("photo"), patientsController.uploadPhoto);
