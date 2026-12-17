import {
  SqlitePatientsRepository,
  type PatientsRepository,
} from "./patients.repository";
import {
  SqliteEncountersRepository,
  type EncountersRepository,
} from "./encounters.repository";
import {
  SqliteMedicationsRepository,
  type MedicationsRepository,
} from "./medications.repository";

/**
 * Ponto único de composição dos adapters de persistência.
 * Os services dependem apenas das interfaces (ports).
 */
export let patientsRepository: PatientsRepository = new SqlitePatientsRepository();
export let encountersRepository: EncountersRepository = new SqliteEncountersRepository();
export let medicationsRepository: MedicationsRepository = new SqliteMedicationsRepository();

export function configureRepositories(adapters: {
  patients?: PatientsRepository;
  encounters?: EncountersRepository;
  medications?: MedicationsRepository;
}): void {
  if (adapters.patients) patientsRepository = adapters.patients;
  if (adapters.encounters) encountersRepository = adapters.encounters;
  if (adapters.medications) medicationsRepository = adapters.medications;
}
