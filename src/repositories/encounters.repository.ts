import { db } from "../database";
import type { CreateEncounterInput } from "../validation/encounters.schemas";

export type EncounterJson = {
  id: number;
  patientId: number;
  startedAt: string;
  chiefComplaint: string;
  notes: string | null;
  professionalId?: number | null;
};

/** PORT: contrato de persistência de atendimentos. */
export interface EncountersRepository {
  findByPatientId(patientId: number): Promise<EncounterJson[]>;
  findById(id: number): Promise<EncounterJson | null>;
  create(
    patientId: number,
    input: CreateEncounterInput,
    professionalId?: number | null,
  ): Promise<EncounterJson>;
}

type EncounterRow = {
  id: number;
  patient_id: number;
  started_at: string;
  chief_complaint: string;
  notes: string | null;
};

function toEncounterJson(row: EncounterRow): EncounterJson {
  return {
    id: row.id,
    patientId: row.patient_id,
    startedAt: row.started_at,
    chiefComplaint: row.chief_complaint,
    notes: row.notes,
  };
}

const SELECT = "SELECT id, patient_id, started_at, chief_complaint, notes FROM encounters";

/** ADAPTER SQLite (better-sqlite3). */
export class SqliteEncountersRepository implements EncountersRepository {
  async findByPatientId(patientId: number): Promise<EncounterJson[]> {
    const rows = db
      .prepare(`${SELECT} WHERE patient_id = ? ORDER BY started_at DESC`)
      .all(patientId) as EncounterRow[];
    return rows.map(toEncounterJson);
  }

  async findById(id: number): Promise<EncounterJson | null> {
    const row = db.prepare(`${SELECT} WHERE id = ?`).get(id) as EncounterRow | undefined;
    return row ? toEncounterJson(row) : null;
  }

  async create(patientId: number, input: CreateEncounterInput): Promise<EncounterJson> {
    const result = db
      .prepare(
        `INSERT INTO encounters (patient_id, started_at, chief_complaint, notes)
         VALUES (?, ?, ?, ?)`,
      )
      .run(patientId, input.startedAt, input.chiefComplaint, input.notes ?? null);

    const created = await this.findById(Number(result.lastInsertRowid));
    return created!;
  }
}
