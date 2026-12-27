# Migrador MongoDB → Neon (fase 1)

Este script copia somente `ebooks` e a configuração `settings.id=site`.
Não migra usuários, autenticação, redefinições de senha, mensagens, depoimentos,
histórico do assistente, status checks, pagamentos ou arquivos.

## Segurança e comportamento

- O pré-teste `preflight_neon_migration.py` é somente leitura: verifica a presença
  das variáveis, conecta ao PostgreSQL e confere o schema. Não grava em nenhuma base.
- O migrador sem argumentos executa **dry-run**: lê as duas bases, valida os documentos
  e mostra contagens; não grava nada.
- A gravação exige `--apply`.
- Usa `ON CONFLICT DO NOTHING`: IDs já existentes no Neon não são sobrescritos.
- Não apaga nem altera documentos no MongoDB.
- Não imprime URLs de conexão, e-mails, conteúdo de mensagens ou outros dados pessoais.
- Use exclusivamente a branch Neon isolada `avki-migration-dev`, nunca a produção.
- Faça backup do MongoDB e confira o destino da conexão antes de qualquer
  execução com `--apply`.

## Ambiente

Na pasta `backend/`, configure no ambiente seguro (não envie os valores pelo chat):

- `MONGO_URL`
- `DB_NAME`
- `NEON_MIGRATION_DATABASE_URL` apontando para a branch Neon `avki-migration-dev`

O migrador aceita `DATABASE_URL` como alternativa para execuções locais controladas,
mas dá prioridade a `NEON_MIGRATION_DATABASE_URL` quando ambas existem.

## Pré-teste somente leitura

Com as dependências do backend instaladas, execute em um ambiente de execução confiável:

```bash
python scripts/preflight_neon_migration.py
```

O relatório não revela credenciais. Ele valida conexão e schema, mas **não consegue
provar sozinho a identidade da branch Neon**. Antes de migrar, confirme no painel Neon
que a conexão usada pertence a `avki-migration-dev`.

## Simulação e cópia

```bash
python scripts/migrate_mongo_to_neon.py
```

Sem argumentos, o comando apenas simula a cópia. Depois de revisar o relatório,
confirmar o backup e validar independentemente que a conexão aponta para a branch
de desenvolvimento, a cópia pode ser executada explicitamente:

```bash
python scripts/migrate_mongo_to_neon.py --apply
```

**Importante sobre a Vercel:** cadastrar uma variável de ambiente não executa
scripts Python avulsos. Não crie uma rota HTTP pública para isso e não execute
migração durante o build ou o startup da aplicação. O pré-teste e o migrador são
comandos de execução única; precisam de um runner seguro que receba as variáveis
protegidas. A Vercel não oferece um shell interativo permanente para rodar esse
comando apenas por cadastrar uma variável.

A execução é repetível sem duplicar IDs, mas não atualiza registros já existentes.
Compare quantidades e IDs e teste as rotas em Preview. O corte do banco, a alteração
de `AVKI_DB_BACKEND` e qualquer mudança em produção exigem uma etapa separada
e autorização explícita.
