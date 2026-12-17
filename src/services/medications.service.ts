/**
 * Service de MedicationRequest (AUTH-8 — regra fina de domínio).
 * Prescrever só é permitido ao papel "profissional" E exclusivamente
 * no atendimento que ele próprio registrou (quando professionalId existe).
 */
import { ForbiddenError } from "../errors/HttpError";
import { medicationsRepository } from "../repositories";
import { getEncounterById } from "./encounters.service";
import type { CreateMedicationInput } from "../validation/medications.schemas";

export type PrescriberActor = {
  id: number;
  role: "admin" | "profissional" | "recepcao";
};

export async function listMedicationsByEncounter(encounterId: number) {
  await getEncounterById(encounterId); // 404 se o atendimento não existe
  return medicationsRepository.findByEncounterId(encounterId);
}

export async function createMedication(
  encounterId: number,
  input: CreateMedicationInput,
  actor?: PrescriberActor,
) {
  const encounter = await getEncounterById(encounterId);

  if (actor) {
    if (actor.role !== "profissional") {
      throw new ForbiddenError("Apenas profissionais de saúde podem prescrever.");
    }
    if (
      encounter.professionalId !== null &&
      encounter.professionalId !== undefined &&
      encounter.professionalId !== actor.id
    ) {
      throw new ForbiddenError(
        "Apenas o profissional que registrou o atendimento pode prescrever nele.",
      );
    }
  }

  return medicationsRepository.create(encounterId, input);
}
