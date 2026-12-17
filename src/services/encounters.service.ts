import { NotFoundError } from "../errors/HttpError";
import { encountersRepository } from "../repositories";
import { getPatientById } from "./patients.service";
import type { CreateEncounterInput } from "../validation/encounters.schemas";

export async function listEncountersByPatient(patientId: number) {
  await getPatientById(patientId); // 404 se o paciente não existe
  return encountersRepository.findByPatientId(patientId);
}

export async function getEncounterById(id: number) {
  const encounter = await encountersRepository.findById(id);
  if (!encounter) {
    throw new NotFoundError("Atendimento não encontrado.");
  }
  return encounter;
}

/** AUTH-8: registra o professionalId de quem abriu o atendimento. */
export async function createEncounter(
  patientId: number,
  input: CreateEncounterInput,
  professionalId: number | null = null,
) {
  await getPatientById(patientId);
  return encountersRepository.create(patientId, input, professionalId);
}
