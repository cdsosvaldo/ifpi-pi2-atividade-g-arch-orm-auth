/**
 * Nível 3 (Caminho B) — Segundo adapter de persistência: InMemory*Repository.
 * Implementa EXATAMENTE as mesmas interfaces (ports) usadas pelos services,
 * permitindo exercitar a aplicação inteira sem tocar no SQLite/Prisma.
 */
import type { PatientJson, PatientsRepository } from "./patients.repository";
import type { EncounterJson, EncountersRepository } from "./encounters.repository";
import type { MedicationJson, MedicationsRepository } from "./medications.repository";
import type {
  CreateUserRecordInput,
  UserPublicJson,
  UserRecord,
  UsersRepository,
} from "./users.repository";
import type { CreatePatientInput } from "../validation/patients.schemas";
import type { CreateEncounterInput } from "../validation/encounters.schemas";
import type { CreateMedicationInput } from "../validation/medications.schemas";

export class InMemoryPatientsRepository implements PatientsRepository {
  private nextId = 1;
  private items: PatientJson[] = [];

  constructor(initial: PatientJson[] = []) {
    this.items = initial.map((p) => ({ ...p }));
    this.nextId = initial.reduce((max, p) => Math.max(max, p.id), 0) + 1;
  }

  async findAll(): Promise<PatientJson[]> {
    return [...this.items].sort((a, b) => a.name.localeCompare(b.name));
  }

  async findById(id: number): Promise<PatientJson | null> {
    const found = this.items.find((p) => p.id === id);
    return found ? { ...found } : null;
  }

  async findByNationalId(nationalId: string): Promise<PatientJson | null> {
    const found = this.items.find((p) => p.nationalId === nationalId);
    return found ? { ...found } : null;
  }

  async create(input: CreatePatientInput): Promise<PatientJson> {
    const created: PatientJson = {
      id: this.nextId++,
      name: input.name,
      birthDate: input.birthDate,
      nationalId: input.nationalId,
      photoUrl: null,
      active: true,
    };
    this.items.push(created);
    return { ...created };
  }

  async updatePhoto(id: number, photoUrl: string): Promise<PatientJson> {
    const item = this.items.find((p) => p.id === id)!;
    item.photoUrl = photoUrl;
    return { ...item };
  }
}

export class InMemoryEncountersRepository implements EncountersRepository {
  private nextId = 1;
  private items: EncounterJson[] = [];

  constructor(initial: EncounterJson[] = []) {
    this.items = initial.map((e) => ({ ...e }));
    this.nextId = initial.reduce((max, e) => Math.max(max, e.id), 0) + 1;
  }

  async findByPatientId(patientId: number): Promise<EncounterJson[]> {
    return this.items
      .filter((e) => e.patientId === patientId)
      .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
  }

  async findById(id: number): Promise<EncounterJson | null> {
    const found = this.items.find((e) => e.id === id);
    return found ? { ...found } : null;
  }

  async create(
    patientId: number,
    input: CreateEncounterInput,
    professionalId: number | null = null,
  ): Promise<EncounterJson> {
    const created: EncounterJson = {
      id: this.nextId++,
      patientId,
      professionalId,
      startedAt: input.startedAt,
      chiefComplaint: input.chiefComplaint,
      notes: input.notes ?? null,
    };
    this.items.push(created);
    return { ...created };
  }
}

export class InMemoryMedicationsRepository implements MedicationsRepository {
  private nextId = 1;
  private items: MedicationJson[] = [];

  async findByEncounterId(encounterId: number): Promise<MedicationJson[]> {
    return this.items
      .filter((m) => m.encounterId === encounterId)
      .sort((a, b) => a.id - b.id);
  }

  async create(encounterId: number, input: CreateMedicationInput): Promise<MedicationJson> {
    const created: MedicationJson = {
      id: this.nextId++,
      encounterId,
      medication: input.medication,
      dosage: input.dosage,
    };
    this.items.push(created);
    return { ...created };
  }
}

export class InMemoryUsersRepository implements UsersRepository {
  private nextId = 1;
  private items: UserRecord[] = [];

  async findByEmail(email: string): Promise<UserRecord | null> {
    const found = this.items.find((u) => u.email === email);
    return found ? { ...found } : null;
  }

  async findById(id: number): Promise<UserRecord | null> {
    const found = this.items.find((u) => u.id === id);
    return found ? { ...found } : null;
  }

  async create(input: CreateUserRecordInput): Promise<UserPublicJson> {
    const created: UserRecord = {
      id: this.nextId++,
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role,
    };
    this.items.push(created);
    return {
      id: created.id,
      name: created.name,
      email: created.email,
      role: created.role,
    };
  }
}
