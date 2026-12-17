import type { PatientsRepository } from "./patients.repository";
import type { EncountersRepository } from "./encounters.repository";
import type { MedicationsRepository } from "./medications.repository";
import { PrismaUsersRepository, type UsersRepository } from "./users.repository";
import { PrismaPatientsRepository } from "./prisma-patients.repository";
import { PrismaEncountersRepository } from "./prisma-encounters.repository";
import { PrismaMedicationsRepository } from "./prisma-medications.repository";

/**
 * Ponto único de composição dos adapters de persistência.
 */
export let patientsRepository: PatientsRepository = new PrismaPatientsRepository();
export let encountersRepository: EncountersRepository = new PrismaEncountersRepository();
export let medicationsRepository: MedicationsRepository = new PrismaMedicationsRepository();
export let usersRepository: UsersRepository = new PrismaUsersRepository();

export function configureRepositories(adapters: {
  patients?: PatientsRepository;
  encounters?: EncountersRepository;
  medications?: MedicationsRepository;
  users?: UsersRepository;
}): void {
  if (adapters.patients) patientsRepository = adapters.patients;
  if (adapters.encounters) encountersRepository = adapters.encounters;
  if (adapters.medications) medicationsRepository = adapters.medications;
  if (adapters.users) usersRepository = adapters.users;
}
