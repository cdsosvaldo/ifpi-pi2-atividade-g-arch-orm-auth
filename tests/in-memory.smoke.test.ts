/**
 * Nível 3 (Caminho B) — Prova material do valor das fronteiras (Ports & Adapters):
 * Roda o servidor HTTP completo usando InMemory*Repository (ZERO SQLite/Prisma)
 * sem alterar uma única linha de rotas, controllers ou services.
 */
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { Server } from "node:http";
import { startServer, jsonRequest, randomCns } from "./helpers";
import {
  configureRepositories,
  patientsRepository as originalPatients,
  encountersRepository as originalEncounters,
  medicationsRepository as originalMedications,
  usersRepository as originalUsers,
} from "../src/repositories";
import {
  InMemoryPatientsRepository,
  InMemoryEncountersRepository,
  InMemoryMedicationsRepository,
  InMemoryUsersRepository,
} from "../src/repositories/in-memory.repositories";

let base = "";
let server: Server;
let api: ReturnType<typeof jsonRequest>;
let tokenProfA = "";
let tokenProfB = "";

before(async () => {
  configureRepositories({
    patients: new InMemoryPatientsRepository([
      {
        id: 1,
        name: "Paciente Em Memória",
        birthDate: "1991-03-14",
        nationalId: "700012345678901",
        photoUrl: null,
        active: true,
      },
    ]),
    encounters: new InMemoryEncountersRepository(),
    medications: new InMemoryMedicationsRepository(),
    users: new InMemoryUsersRepository(),
  });

  ({ base, server } = await startServer());
  api = jsonRequest(base);

  const profA = { name: "Dra. Mem A", email: "mema@local.test", password: "senha-segura-mem", role: "profissional" };
  const profB = { name: "Dr. Mem B", email: "memb@local.test", password: "senha-segura-mem", role: "profissional" };

  assert.equal((await api("/api/auth/register", { method: "POST", body: JSON.stringify(profA) })).status, 201);
  assert.equal((await api("/api/auth/register", { method: "POST", body: JSON.stringify(profB) })).status, 201);

  tokenProfA = ((await (await api("/api/auth/login", { method: "POST", body: JSON.stringify({ email: profA.email, password: profA.password }) })).json()) as { token: string }).token;
  tokenProfB = ((await (await api("/api/auth/login", { method: "POST", body: JSON.stringify({ email: profB.email, password: profB.password }) })).json()) as { token: string }).token;
});

after(() => {
  server.close();
  configureRepositories({
    patients: originalPatients,
    encounters: originalEncounters,
    medications: originalMedications,
    users: originalUsers,
  });
});

test("N3 InMemory — fluxo completo Patient -> Encounter -> Medication + ownership sem banco", async () => {
  const cns = randomCns();
  const createdPatientRes = await api("/api/patients", {
    method: "POST",
    headers: { Authorization: `Bearer ${tokenProfA}` },
    body: JSON.stringify({ name: "Paciente N3", birthDate: "1995-05-05", nationalId: cns }),
  });
  assert.equal(createdPatientRes.status, 201);
  const patient = (await createdPatientRes.json()) as { id: number };

  // Invariante N1 preservada em memória: CNS duplicado -> 409
  const dupRes = await api("/api/patients", {
    method: "POST",
    headers: { Authorization: `Bearer ${tokenProfA}` },
    body: JSON.stringify({ name: "Duplicado N3", birthDate: "1995-05-05", nationalId: cns }),
  });
  assert.equal(dupRes.status, 409);

  // Prof A cria atendimento
  const encRes = await api(`/api/patients/${patient.id}/encounters`, {
    method: "POST",
    headers: { Authorization: `Bearer ${tokenProfA}` },
    body: JSON.stringify({ startedAt: "2026-10-01T11:00", chiefComplaint: "Consulta em memória" }),
  });
  assert.equal(encRes.status, 201);
  const enc = (await encRes.json()) as { id: number };

  // Prof A pode prescrever no próprio atendimento -> 201
  const medOk = await api(`/api/encounters/${enc.id}/medications`, {
    method: "POST",
    headers: { Authorization: `Bearer ${tokenProfA}` },
    body: JSON.stringify({ medication: "Dipirona 500mg", dosage: "1 comp 6/6h" }),
  });
  assert.equal(medOk.status, 201);

  // Prof B NÃO pode prescrever no atendimento de Prof A -> 403
  const medBlocked = await api(`/api/encounters/${enc.id}/medications`, {
    method: "POST",
    headers: { Authorization: `Bearer ${tokenProfB}` },
    body: JSON.stringify({ medication: "Invasão", dosage: "1x" }),
  });
  assert.equal(medBlocked.status, 403);
});
