import { prisma } from "./prisma.client";
import type { EncounterJson, EncountersRepository } from "./encounters.repository";
import type { CreateEncounterInput } from "../validation/encounters.schemas";

/** ADAPTER Prisma implementando o MESMO port EncountersRepository. */
export class PrismaEncountersRepository implements EncountersRepository {
  async findByPatientId(patientId: number): Promise<EncounterJson[]> {
    return prisma.encounter.findMany({
      where: { patientId },
      orderBy: { startedAt: "desc" },
    });
  }

  async findById(id: number): Promise<EncounterJson | null> {
    return prisma.encounter.findUnique({ where: { id } });
  }

  async create(patientId: number, input: CreateEncounterInput): Promise<EncounterJson> {
    return prisma.encounter.create({
      data: {
        patientId,
        startedAt: input.startedAt,
        chiefComplaint: input.chiefComplaint,
        notes: input.notes ?? null,
      },
    });
  }
}
