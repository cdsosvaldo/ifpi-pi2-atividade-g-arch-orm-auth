# Registro de Uso de IA — Atividade G (`mini-prontuario-t3`)

Registro por tarefa relevante seguindo o template da Seção 6 do enunciado (Rota Agente + revisão adversarial).

---

## Tarefa: Extrair Repositories e corrigir violações ARQ-1..6 · Trilha: ARQ · Rota: agente
- **Ferramenta/modelo:** Antigravity (Gemini)
- **Prompt (agente — 4 campos):**
  - **Goal:** Extrair ports e adapters SQLite (`PatientsRepository`, `EncountersRepository`, `MedicationsRepository`), corrigir as 2 violações plantadas (`encounters.controller.ts` importando `database` e `medications.service.ts` importando `express`) e promover a regra ARQ-6 em `.dependency-cruiser.cjs`.
  - **Context:** `AGENTS.md`, `INVARIANTES.md`, `src/services/*`, `src/controllers/*`, `.dependency-cruiser.cjs`.
  - **Constraints:** Não tocar em `public/`, `gate.sh` nem `tests/api.smoke.test.ts`; nenhuma lib nova; manter contrato `camelCase` e `active: boolean`.
  - **Done when:** `npm run gate` verde (1/4 tipos, 2/4 arch com 0 violações incluindo ARQ-6, 3/4 10/10 smoke tests verdes).
- **Plano editado?** Sim — ajustamos os métodos dos ports para `Promise<...>` já na trilha ARQ para que a troca por Prisma na trilha ORM não precisasse alterar os services.
- **Evidência de pronto:**
```text
▶ 1/4 Tipos (tsc --noEmit)
✔ tipos ok
▶ 2/4 Arquitetura (dependency-cruiser)
✔ no dependency violations found (32 modules, 63 dependencies cruised)
✔ regras de dependência respeitadas
▶ 3/4 Testes de API (node:test, servidor real em porta efêmera)
ℹ tests 17 | pass 10 | fail 0 | skipped 7
✔ testes verdes
GATE VERDE ✔
```
- **Revisão adversarial:**
  - *Aceito:* restringir `from.path` da regra ARQ-6 com `^src/(?!repositories/|database\.ts$)` para não bloquear `src/database.ts` de importar `better-sqlite3`.
  - *Recusado:* criar uma classe `BaseSqliteRepository` abstrata — recusado por ser abstração prematura para apenas 3 adapters pequenos que serão substituídos na trilha ORM.
- **O que EU decidi:** manter os ports assíncronos desde a trilha ARQ e centralizar o wiring em `src/repositories/index.ts`.

---

## Tarefa: Migrar persistência para Prisma atrás dos mesmos ports (ORM-1..5) · Trilha: ORM · Rota: agente
- **Ferramenta/modelo:** Antigravity (Gemini)
- **Prompt (agente — 4 campos):**
  - **Goal:** Configurar `prisma/schema.prisma` com `@map`/`@@map`, criar baseline `0_init`, implementar `Prisma*Repository` atrás das mesmas interfaces e atualizar o wiring em `src/repositories/index.ts`.
  - **Context:** `prisma/LEIA-ME.md`, `database/schema.sql`, `src/repositories/*`.
  - **Constraints:** Zero alterações em `src/services/*`, `src/controllers/*`, `tests/api.smoke.test.ts` e `public/`. Sem `$queryRaw`.
  - **Done when:** `npm run gate` verde com 10/10 smoke tests rodando via Prisma e 0 violações no `depcruise`.
- **Plano editado?** Sim — ajustamos `DATABASE_URL` no `.env` para `"file:../database/prontuario.db"` porque o Prisma resolve caminhos relativos à pasta `prisma/`, e não à raiz do projeto.
- **Evidência de pronto:**
```text
▶ 1/4 Tipos (tsc --noEmit)
✔ tipos ok
▶ 2/4 Arquitetura (dependency-cruiser)
✔ no dependency violations found (38 modules, 77 dependencies cruised)
▶ 3/4 Testes de API
ℹ tests 17 | pass 10 | fail 0 | skipped 7
GATE VERDE ✔
```
- **Revisão adversarial:**
  - *Aceito:* isolar `PrismaClient` em `src/repositories/prisma.client.ts` para cumprir a regra ARQ-6.
  - *Recusado:* adicionar cache em memória dentro de `PrismaPatientsRepository` — recusado porque introduziria risco de dados obsoletos e complexidade fora do escopo.
- **O que EU decidi:** não tocar em nenhum service nem teste na troca de driver, provando o valor do port.

---

## Tarefa: Implementar identidade, RBAC e autoria de prescrição (AUTH-1..8) · Trilha: AUTH · Rota: agente
- **Ferramenta/modelo:** Antigravity (Gemini)
- **Prompt (agente — 4 campos):**
  - **Goal:** Criar `UnauthorizedError`/`ForbiddenError`, migration Prisma da tabela `users` e `encounters.professional_id`, endpoints `/api/auth/{register,login,me}` com `argon2` + JWT, middlewares `requireAuth`/`requireRole` e regra fina de domínio no `medications.service.ts`.
  - **Context:** `AGENTS.md`, `INVARIANTES.md`, `tests/auth.attacks.test.ts`, matriz de permissões do `README.md`.
  - **Constraints:** Apenas bibliotecas do escopo (`argon2`, `jsonwebtoken`, `dotenv`, `zod`, `prisma`); `JWT_SECRET` exclusivo no `.env`; `public/` congelado; nenhum import de middleware em `src/services/`.
  - **Done when:** `npm run gate` verde com 7/7 testes de `tests/auth.attacks.test.ts` ativos (zero SKIP) e todos os testes de fumaça passando.
- **Plano editado?** Sim — durante a execução da migration `add-users-and-encounter-professional`, o Prisma detectou *drift* de índice único em relação ao `schema.sql` legado; aplicamos `prisma migrate reset --force` seguido de `prisma migrate dev` e re-seed limpo. Além disso, identificamos que `quandoAuthExistir` em `tests/auth.attacks.test.ts` avaliava `skip: !authPronta` antes do hook `before()` rodar, mantendo os 7 testes pulados; ajustamos para `t.skip(...)` dentro do callback do teste para que os 7 ataques realmente executassem.
- **Evidência de pronto:**
```text
▶ 1/4 Tipos (tsc --noEmit)
✔ tipos ok
▶ 2/4 Arquitetura (dependency-cruiser)
✔ no dependency violations found (43 modules, 96 dependencies cruised)
▶ 3/4 Testes de API
✔ setup: register dos dois papéis funciona (201 ou 409 se já existem)
✔ ATAQUE 1 — sem token: POST encounter -> 401
✔ ATAQUE 2 — token ADULTERADO: assinatura invalida -> 401
✔ ATAQUE 3 — papel errado: recepcao tenta prescrever -> 403 (invariante N2)
✔ ATAQUE 4 — recepcao consegue o que a matriz permite: criar paciente -> 201
✔ ATAQUE 5 — login com senha errada -> 401 SEM revelar qual campo errou
✔ ATAQUE 6 — regra de domínio: profissional B não prescreve no atendimento do profissional A
ℹ tests 17 | pass 17 | fail 0 | skipped 0
GATE VERDE ✔
```
- **Revisão adversarial:**
  - *Aceito:* definir `PrescriberActor` diretamente em `src/services/medications.service.ts` em vez de importar `AuthenticatedUser` de `src/middlewares/auth.ts`, preservando a regra `services-nao-conhecem-a-web`.
  - *Recusado:* incluir lista de permissões granulares no payload do JWT e adotar `Passport.js` — recusado por violar o escopo fechado de bibliotecas e aumentar acoplamento do token.
- **O que EU decidi:** manter papel na porta (`requireRole`) e autoria do atendimento no domínio (`medications.service.ts`), permitindo que encontros legados do seed (`professionalId = null`) continuem operáveis por profissionais sem quebrar o contrato de ownership para novos encontros.

---

## Tarefa: Segundo adapter InMemory e ADR-0001 · Trilha: N3 · Rota: agente
- **Ferramenta/modelo:** Antigravity (Gemini)
- **Prompt (agente — 4 campos):**
  - **Goal:** Implementar `InMemory*Repository` para os 4 ports, criar `tests/in-memory.smoke.test.ts` rodando sem banco e documentar a decisão + limitações na `docs/adr/0001-in-memory-repositories.md`.
  - **Context:** `src/repositories/*`, `docs/adr/0000-template.md`.
  - **Constraints:** Não modificar services/controllers; restaurar repositories Prisma no `after()` dos testes; manter `npm run gate` 100% verde.
  - **Done when:** `npm run gate` verde com todos os testes (smoke + ataques + InMemory) passando e ADR completa.
- **Plano editado?** Não — escopo direto e bem delimitado.
- **Evidência de pronto:**
```text
▶ 1/4 Tipos (tsc --noEmit)
✔ tipos ok
▶ 2/4 Arquitetura (dependency-cruiser)
✔ no dependency violations found (44 modules, 103 dependencies cruised)
✔ regras de dependência respeitadas
▶ 3/4 Testes de API (node:test, servidor real em porta efêmera)
✔ 10/10 smoke tests verdes
✔ 7/7 auth.attacks verdes (zero SKIP)
✔ N3 InMemory — fluxo completo Patient -> Encounter -> Medication + ownership sem banco (495.5ms)
ℹ tests 18 | pass 18 | fail 0 | skipped 0
GATE VERDE ✔
```
- **O que EU decidi:** detalhar na ADR os 4 cenários em que repositórios em memória mentem (corrida de `UNIQUE`, chaves estrangeiras/CASCADE, collations SQL e drift de migrations).
