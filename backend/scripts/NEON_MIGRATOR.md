# Migrador MongoDB → Neon (fase 1)

Este script copia somente `ebooks` e a configuração `settings.id=site`.
Não migra usuários, autenticação, redefinições de senha, mensagens, depoimentos,
histórico do assistente, status checks, pagamentos ou arquivos.

## Segurança e comportamento

- Sem argumentos, executa **dry-run**: lê as duas bases, valida os documentos e
  mostra contagens; não grava nada.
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

O script aceita `DATABASE_URL` como alternativa para execuções locais controladas,
mas dá prioridade a `NEON_MIGRATION_DATABASE_URL` quando ambas existem.

Instale as dependências do backend e execute:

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
scripts Python avulsos. Este projeto ainda precisa de um runner seguro e verificável
para executar o migrador; não crie uma rota HTTP pública para isso e não execute
migração durante o build ou o startup da aplicação. A variável na Vercel só deve
ser cadastrada depois de confirmarmos como o runner vai consumi-la.

A execução é repetível sem duplicar IDs, mas não atualiza registros já existentes.
Compare quantidades e IDs e teste as rotas em Preview. O corte do banco, a alteração
de `AVKI_DB_BACKEND` e qualquer mudança em produção exigem uma etapa separada
e autorização explícita.
