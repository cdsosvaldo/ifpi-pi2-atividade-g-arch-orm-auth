# Mini-Prontuário T3 — Atividade G (Arquitetura, ORM e Autenticação)

Projeto completo dos **Níveis 1, 2 e 3** da **Atividade G** (TEC.1052 · Programação para Internet II · IFPI · ADS IV · Prof. Rogério Silva).

## Como executar

```bash
npm install
cp .env.example .env      # preencha JWT_SECRET (64 hex) e DATABASE_URL="file:../database/prontuario.db"
npx prisma migrate deploy # aplica 0_init + add-users-and-encounter-professional
npx prisma generate
npm run gate              # tipos + dependency-cruiser + todos os testes (smoke + ataques + N3)
npm run dev               # http://localhost:3000 (tela de login acende automaticamente)
```

---

## O que foi feito por nível

### Nível 1 — Essencial ("Refatorar sem quebrar": Trilhas ARQ + ORM)
- **ARQ-1..3:** criadas interfaces (*ports*) `PatientsRepository`, `EncountersRepository` e `MedicationsRepository` com adapters SQLite em `src/repositories/`. Todo SQL saiu dos services.
- **ARQ-4 e ARQ-5:** removidas as duas violações plantadas da Regra da Dependência:
  1. `src/controllers/encounters.controller.ts` deixou de importar `src/database`.
  2. `src/services/medications.service.ts` deixou de importar `Request` do Express.
- **ARQ-6:** adicionada a 4ª regra em `.dependency-cruiser.cjs` (`so-repositories-importam-o-driver`), proibindo qualquer arquivo fora de `src/repositories/` de importar `src/database`, `better-sqlite3` ou `@prisma`.
- **ORM-1..5:** configurado `prisma/schema.prisma` com `@map`/`@@map`, criada baseline `prisma/migrations/0_init/migration.sql` e reimplementados todos os repositories com Prisma atrás das **mesmas interfaces** (zero alteração nos services e zero alteração nos testes de fumaça durante ARQ e ORM).

### Nível 2 — Proficiente (Trilha AUTH completa + Matriz de Permissões + 7/7 Ataques)
- **AUTH-1:** adicionados `UnauthorizedError` (401) e `ForbiddenError` (403) em `src/errors/HttpError.ts`.
- **AUTH-2:** criada via Prisma migration (`prisma/migrations/20261217080432_add_users_and_encounter_professional/`) a tabela `users` (`password_hash`, `email @unique`, `role`) e a coluna `encounters.professional_id` (respeitando OP-1).
- **AUTH-3 & AUTH-4:** implementados `POST /api/auth/register` (hash `argon2` antes de tocar o banco, sem retornar senha), `POST /api/auth/login` (`argon2.verify`, mensagem genérica 401 anti-enumeração, JWT assinado com `process.env.JWT_SECRET` contendo apenas `{ id, name, role }`) e `GET /api/auth/me`.
- **AUTH-5..7:** implementados `requireAuth` (tradução de `jwt.verify` para `UnauthorizedError` 401) e `requireRole(...)` (403) em `src/middlewares/auth.ts`, aplicando integralmente a matriz de permissões em `patients.routes.ts`, `encounters.routes.ts` e `medications.routes.ts`.
- **AUTH-8 (regra fina de domínio):** `encounters.service.ts` grava o `professionalId` de quem abriu o atendimento, e `medications.service.ts` garante no domínio que apenas o papel `profissional` **dono do atendimento** pode prescrever nele (`ATAQUE 6 → 403`).
- **Frontend (`public/`):** mantido 100% congelado; a tela de login e o crachá de papel acendem automaticamente.

### Nível 3 — Avançado (Caminho B: `InMemory*Repository` + ADR)
- Implementados `InMemoryPatientsRepository`, `InMemoryEncountersRepository`, `InMemoryMedicationsRepository` e `InMemoryUsersRepository` em `src/repositories/in-memory.repositories.ts`.
- Adicionada suíte `tests/in-memory.smoke.test.ts` exercitando todo o fluxo HTTP (incluindo CNS duplicado 409 e regra de autoria 403) com zero acesso ao banco.
- Documentada decisão, trade-offs e limitações ("quando um repositório em memória mente") em `docs/adr/0001-in-memory-repositories.md`.

---

## Resposta à pergunta de projeto do TODO AUTH-4

> **Por que o schema de REGISTRO valida o tamanho mínimo da senha (`min 8`), mas o de LOGIN não deve rejeitar senha curta com `400`?**

Rejeitar senhas curtas com `400 Bad Request` no endpoint de **login** vaza informações úteis para atacantes e degrada a segurança por três motivos:
1. **Vazamento de política e redução do espaço de busca:** um atacante que envia senhas curtas descobre imediatamente a regra mínima de senha do sistema (ex.: "senhas < 8 nunca existem") apenas observando a diferença entre `400` e `401`.
2. **Oráculo de enumeração / comportamento inconsistente:** todas as falhas de autenticação no login devem convergir para uma resposta uniforme (`401 Credenciais inválidas.`), impedindo diferenciar "e-mail inexistente", "senha fora do padrão" ou "senha errada".
3. **Compatibilidade com contas legadas:** se a política mínima subir no futuro (ex.: de 8 para 12 caracteres), rejeitar no login com `400` bloquearia usuários legítimos que já tinham senhas antigas antes mesmo de o sistema oferecer fluxo de troca de senha.

---

## Autoavaliação

- **Decisão mais difícil e por quê:** definir os contratos dos repositories como `async` (`Promise<...>`) já na trilha ARQ mesmo usando `better-sqlite3` (síncrono). No primeiro momento parecia adicionar `async/await` desnecessário, mas essa decisão evitou quebrar a assinatura dos ports e dos services quando o Prisma entrou na trilha ORM. Também exigiu cuidado na regra de domínio de prescrição (AUTH-8) definir o tipo `PrescriberActor` no service em vez de importar `AuthenticatedUser` do middleware, mantendo o `dependency-cruiser` limpo.
- **Achado de IA que recusamos e o motivo:** durante a revisão da trilha AUTH, foi sugerido adicionar um campo `permissions[]` dentro do payload do JWT e uma camada extra de `AuthControllerFactory` + `Passport.js`. Recusamos ambos: `Passport.js` viola o escopo fechado de bibliotecas (`AGENTS.md`), factories extras geram *Lasagna Code* sem necessidade real, e colocar permissões detalhadas no JWT dificulta auditoria/revogação — manter a matriz declarativa no código com `requireRole` + regra de autoria no service é mais simples e auditável.
- **O que faríamos diferente começando de novo:** na baseline do Prisma (`ORM-5`), alinharíamos imediatamente a migration inicial `0_init` com `prisma migrate reset` + seed automatizado via `prisma/seed.ts`, evitando o *drift* inicial causado pela diferença de nome de índice único entre `database/schema.sql` e o gerado pelo Prisma.
