/**
 * Service de MedicationRequest — corrigida a violação ARQ-5
 * (sem import de Express) e extraído o port MedicationsRepository.
 */
import { medicationsRepository } from "../repositories";
import { getEncounterById } from "./encounters.service";
import type { CreateMedicationInput } from "../validation/medications.schemas";

export async function listMedicationsByEncounter(encounterId: number) {
  await getEncounterById(encounterId); // 404 se o atendimento não existe
  return medicationsRepository.findByEncounterId(encounterId);
}

export async function createMedication(encounterId: number, input: CreateMedicationInput) {
  await getEncounterById(encounterId);
  return medicationsRepository.create(encounterId, input);
}
