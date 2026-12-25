# Spotter · Treino a dois

App Android de treino para casais, com app próprio para Galaxy Watch.

- `web/`: telas e regras (Vite + TypeScript). `npm ci && npm test && npm run build` gera os arquivos em `app/src/main/assets`.
- `app/`: camada Android (login Google, alarme do descanso, relógio, salvar e compartilhar arquivos).
- `wear/`: app do Galaxy Watch.
- `keystore/`: chave de assinatura. Sem ela, as atualizações não instalam por cima.

Não mudar: `applicationId` (`com.treinoadois.app`), a chave, o projeto Firebase e o endereço interno `appassets.androidplatform.net` (a cópia offline do aparelho depende dele).

## Dados da 5.0

Ficam em `couples/{código}/sessions/`, com ids `v5~...` (modo de teste: `v5t~...`), porque as regras publicadas liberam só essa coleção. Os documentos da 4.5 são apenas lidos. Documentos da 5.0 nunca usam `date` ou `updatedAt` na raiz: é isso que os mantém invisíveis para a 4.5. Detalhes em `web/src/data/syncEngine.ts`.

O banco de treinos fica em `web/src/domain/workoutBank.ts` e o de exercícios em `exerciseLibrary.ts` e `library2.ts`. Edições do casal vão para `lib~` (exercícios) e `wk~` (treinos).

Testes de ponta a ponta (precisam do Playwright): `web/tests/e2e/`.
