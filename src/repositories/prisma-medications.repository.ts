import { prisma } from "./prisma.client";
import type { MedicationJson, MedicationsRepository } from "./medications.repository";
import type { CreateMedicationInput } from "../validation/medications.schemas";

/** ADAPTER Prisma implementando o MESMO port MedicationsRepository. */
export class PrismaMedicationsRepository implements MedicationsRepository {
  async findByEncounterId(encounterId: number): Promise<MedicationJson[]> {
    return prisma.medicationRequest.findMany({
      where: { encounterId },
      orderBy: { id: "asc" },
    });
  }

  async create(encounterId: number, input: CreateMedicationInput): Promise<MedicationJson> {
    return prisma.medicationRequest.create({
      data: {
        encounterId,
        medication: input.medication,
        dosage: input.dosage,
      },
    });
  }
}
