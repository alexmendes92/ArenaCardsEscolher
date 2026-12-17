# Fontes públicas

A ordem nas listas de 2018, 2022 e 2026 é significativa. Atualize apenas os sete campos públicos em sources/ (esquema estrito em scripts/sync-catalog.mjs). Não copie arquivos brutos de estoque, preços, disponibilidade ou dados do CRM. Uma origem externa é opcional.

Rode npm run catalog:sync e npm run catalog:check. Confira o diff do JSON gerado, IDs, aliases e variantes; não renumere códigos já usados por listas salvas.
