# ADR-0001: Segundo Adapter de Persistência em Memória (`InMemory*Repository`)

- **Status:** aceito
- **Data:** 2026-12-17
- **Autores:** Osvaldo Santos

## Contexto

Na trilha ARQ separamos a regra de negócio (services) da persistência por meio de interfaces (*ports*) em `src/repositories/`, e na trilha ORM trocamos `better-sqlite3` por Prisma atrás dos mesmos contratos. Precisávamos provar de forma executável — e não apenas teórica — que nossos casos de uso (incluindo autenticação, RBAC e autoria de prescrições) funcionam completamente desacoplados de banco de dados.

## Decisão

Implementaremos um segundo conjunto de adapters (`InMemoryPatientsRepository`, `InMemoryEncountersRepository`, `InMemoryMedicationsRepository` e `InMemoryUsersRepository`) respeitando exatamente as mesmas interfaces de `src/repositories/`, somado a uma suíte de testes (`tests/in-memory.smoke.test.ts`) que executa todo o fluxo da API sem tocar no SQLite/Prisma.

## Alternativas consideradas

- **Mockar o `PrismaClient` com spies/stubs** — recusada porque acopla os testes à API interna do Prisma (`prisma.patient.findUnique`), quebrando qualquer refatoração do adapter de persistência.
- **Usar apenas banco SQLite em arquivo em todos os testes** — recusada para esta prova porque não comprova isolamento real de infraestrutura nem oferece testes livres de I/O de disco.

## Consequências

### O que fica melhor
- **Prova concreta das fronteiras:** trocar todos os repositórios por implementações em memória não exigiu alterar uma única linha de `routes/`, `controllers/` ou `services/`.
- **Feedback instantâneo e determinístico:** os testes em memória rodam sem depender de estado prévio em `database/prontuario.db`.

### O que fica pior e quando um repositório em memória **mente para você**
Um repositório em memória é útil para testar regras de domínio, mas **nunca substitui totalmente testes contra o banco real**, porque ele mente em pontos críticos:
1. **Concorrência e restrições `UNIQUE`:** no `InMemoryPatientsRepository`, o checar-antes-de-inserir no JavaScript single-thread não reproduz janelas de corrida reais entre duas requisições simultâneas — quem realmente garante a invariante N1 em produção é o índice `UNIQUE` no banco.
2. **Chaves estrangeiras e `ON DELETE CASCADE`:** arrays em memória não aplicam integridade referencial automaticamente; um bug que inserisse um `encounter` com `patientId` órfão passaria despercebido se o service esquecesse a checagem.
3. **Semântica SQL (collations, `ORDER BY`, tipos e migrations):** `localeCompare` em JS pode ordenar acentos diferente do SQLite/PostgreSQL, e nenhum erro de `schema.prisma` desatualizado ou migration quebrada (OP-1) aparece em memória.
4. **Custo de manutenção:** toda mudança de contrato nos *ports* agora precisa ser mantida em dois adapters (Prisma + InMemory) respeitando o princípio de Liskov (LSP).
