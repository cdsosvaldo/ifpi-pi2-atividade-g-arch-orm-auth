import { db } from "../database";
import type { CreatePatientInput } from "../validation/patients.schemas";

export type PatientJson = {
  id: number;
  name: string;
  birthDate: string;
  nationalId: string;
  photoUrl: string | null;
  active: boolean;
};

/** PORT: contrato que o service enxerga (agnóstico de driver/ORM). */
export interface PatientsRepository {
  findAll(): Promise<PatientJson[]>;
  findById(id: number): Promise<PatientJson | null>;
  findByNationalId(nationalId: string): Promise<PatientJson | null>;
  create(input: CreatePatientInput): Promise<PatientJson>;
  updatePhoto(id: number, photoUrl: string): Promise<PatientJson>;
}

type PatientRow = {
  id: number;
  name: string;
  birth_date: string;
  national_id: string;
  photo_url: string | null;
  active: number;
};

/** Tradução banco (snake_case) -> API (camelCase). */
function toPatientJson(row: PatientRow): PatientJson {
  return {
    id: row.id,
    name: row.name,
    birthDate: row.birth_date,
    nationalId: row.national_id,
    photoUrl: row.photo_url,
    active: row.active === 1,
  };
}

const SELECT = "SELECT id, name, birth_date, national_id, photo_url, active FROM patients";

/** ADAPTER SQLite (better-sqlite3). */
export class SqlitePatientsRepository implements PatientsRepository {
  async findAll(): Promise<PatientJson[]> {
    const rows = db.prepare(`${SELECT} ORDER BY name`).all() as PatientRow[];
    return rows.map(toPatientJson);
  }

  async findById(id: number): Promise<PatientJson | null> {
    const row = db.prepare(`${SELECT} WHERE id = ?`).get(id) as PatientRow | undefined;
    return row ? toPatientJson(row) : null;
  }

  async findByNationalId(nationalId: string): Promise<PatientJson | null> {
    const row = db
      .prepare(`${SELECT} WHERE national_id = ?`)
      .get(nationalId) as PatientRow | undefined;
    return row ? toPatientJson(row) : null;
  }

  async create(input: CreatePatientInput): Promise<PatientJson> {
    const result = db
      .prepare(
        `INSERT INTO patients (name, birth_date, national_id, active)
         VALUES (?, ?, ?, 1)`,
      )
      .run(input.name, input.birthDate, input.nationalId);

    const created = await this.findById(Number(result.lastInsertRowid));
    return created!;
  }

  async updatePhoto(id: number, photoUrl: string): Promise<PatientJson> {
    db.prepare("UPDATE patients SET photo_url = ? WHERE id = ?").run(photoUrl, id);
    const updated = await this.findById(id);
    return updated!;
  }
}
