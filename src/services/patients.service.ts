/**
 * Service de Patient — decide regras de negócio e depende apenas
 * do port PatientsRepository (zero SQL e zero driver aqui).
 */
import { ConflictError, NotFoundError } from "../errors/HttpError";
import { patientsRepository } from "../repositories";
import type { CreatePatientInput } from "../validation/patients.schemas";

export async function listPatients() {
  return patientsRepository.findAll();
}

export async function getPatientById(id: number) {
  const patient = await patientsRepository.findById(id);
  if (!patient) {
    throw new NotFoundError("Paciente não encontrado.");
  }
  return patient;
}

export async function createPatient(input: CreatePatientInput) {
  const duplicate = await patientsRepository.findByNationalId(input.nationalId);
  if (duplicate) {
    throw new ConflictError("Já existe um paciente com este CNS.");
  }
  return patientsRepository.create(input);
}

export async function setPatientPhoto(id: number, photoUrl: string) {
  await getPatientById(id); // garante o 404 antes de gravar
  return patientsRepository.updatePhoto(id, photoUrl);
}
