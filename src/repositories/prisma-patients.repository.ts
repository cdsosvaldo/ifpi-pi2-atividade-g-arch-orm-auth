import { prisma } from "./prisma.client";
import type { PatientJson, PatientsRepository } from "./patients.repository";
import type { CreatePatientInput } from "../validation/patients.schemas";

function toPatientJson(row: {
  id: number;
  name: string;
  birthDate: string;
  nationalId: string;
  photoUrl: string | null;
  active: number;
}): PatientJson {
  return {
    id: row.id,
    name: row.name,
    birthDate: row.birthDate,
    nationalId: row.nationalId,
    photoUrl: row.photoUrl,
    active: row.active === 1,
  };
}

/** ADAPTER Prisma implementando o MESMO port PatientsRepository. */
export class PrismaPatientsRepository implements PatientsRepository {
  async findAll(): Promise<PatientJson[]> {
    const rows = await prisma.patient.findMany({ orderBy: { name: "asc" } });
    return rows.map(toPatientJson);
  }

  async findById(id: number): Promise<PatientJson | null> {
    const row = await prisma.patient.findUnique({ where: { id } });
    return row ? toPatientJson(row) : null;
  }

  async findByNationalId(nationalId: string): Promise<PatientJson | null> {
    const row = await prisma.patient.findUnique({ where: { nationalId } });
    return row ? toPatientJson(row) : null;
  }

  async create(input: CreatePatientInput): Promise<PatientJson> {
    const row = await prisma.patient.create({
      data: {
        name: input.name,
        birthDate: input.birthDate,
        nationalId: input.nationalId,
        active: 1,
      },
    });
    return toPatientJson(row);
  }

  async updatePhoto(id: number, photoUrl: string): Promise<PatientJson> {
    const row = await prisma.patient.update({
      where: { id },
      data: { photoUrl },
    });
    return toPatientJson(row);
  }
}
