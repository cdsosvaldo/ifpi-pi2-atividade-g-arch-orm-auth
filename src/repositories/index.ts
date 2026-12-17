import type { PatientsRepository } from "./patients.repository";
import type { EncountersRepository } from "./encounters.repository";
import type { MedicationsRepository } from "./medications.repository";
import { PrismaPatientsRepository } from "./prisma-patients.repository";
import { PrismaEncountersRepository } from "./prisma-encounters.repository";
import { PrismaMedicationsRepository } from "./prisma-medications.repository";

/**
 * Ponto único de composição dos adapters de persistência.
 * Trilha ORM: trocamos Sqlite*Repository por Prisma*Repository
 * sem tocar em uma única linha dos services.
 */
export let patientsRepository: PatientsRepository = new PrismaPatientsRepository();
export let encountersRepository: EncountersRepository = new PrismaEncountersRepository();
export let medicationsRepository: MedicationsRepository = new PrismaMedicationsRepository();

export function configureRepositories(adapters: {
  patients?: PatientsRepository;
  encounters?: EncountersRepository;
  medications?: MedicationsRepository;
}): void {
  if (adapters.patients) patientsRepository = adapters.patients;
  if (adapters.encounters) encountersRepository = adapters.encounters;
  if (adapters.medications) medicationsRepository = adapters.medications;
}
