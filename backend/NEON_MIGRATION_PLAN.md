# AVKI — plano de migração MongoDB para Neon PostgreSQL

## Estado e segurança

- Projeto Neon: `avki`, branch `production` existente.
- Esta branch Git é isolada: `feature/neon-postgres-migration`.
- O MongoDB continua sendo a fonte de verdade até a migração de dados e a validação ponta a ponta.
- O schema e as tabelas de desenvolvimento foram criados apenas na branch Neon `avki-migration-dev`; nenhuma variável de produção foi alterada.
- Não migrar nem substituir o provedor de identidade atual como parte da migração do banco.

## Inventário observado no código

| Coleção MongoDB | Uso observado | Estratégia PostgreSQL proposta |
|---|---|---|
| `ebooks` | Catálogo, filtros, contagem de visualizações/cliques, CRUD e sincronização com planilha | Tabela relacional `ebooks`; UUID/string ID preservado; índices em categoria, destaque e data |
| `settings` | Documento singleton `id=site`, banner, contatos, vídeos, conteúdo, branding e tema | `site_settings` com campos escalares e JSONB para vídeos/conteúdo/branding/tema |
| `contact_messages` | Formulário público, caixa administrativa e marcação como lida | Tabela `contact_messages` com índice por data e estado de leitura |
| `testimonials` | Depoimentos publicados | Tabela `testimonials` |
| `chat_sessions` | Histórico de conversa; atualizações com push de mensagens | Tabela `chat_sessions`, mensagens JSONB inicialmente para preservar ordem e timestamps |
| `users` | Perfis e atribuição de papéis | Tabela `users`, chave única em `user_id`; preservar regras de papel |
| `admin_auth` | Hash da senha administrativa, documento singleton `_id=primary` | Tabela restrita `admin_credentials`; nunca expor hash em endpoints públicos |
| `admin_password_resets` | Tokens de recuperação armazenados como hash, validade e uso único | Tabela restrita `admin_password_resets`; índice por e-mail/expiração e consumo atômico |
| `status_checks` | Endpoint de verificação de conectividade | Tabela `status_checks` |

## Dependências e pontos de atenção

- Backend atual: FastAPI assíncrono + Motor/PyMongo; o acesso compartilhado está em `backend/lib/db.py`.
- Rotas importam diretamente `from lib.db import db`; a troca não pode ser feita só substituindo o driver.
- Operações Mongo que exigem tradução explícita: `find/find_one`, projeções, `sort/to_list`, `count_documents`, `insert_one/insert_many`, `update_one` com `$set/$inc/$push/$setOnInsert`, `find_one_and_update`, `delete_one/delete_many`, `upsert`.
- `backend/seed.py` semeia ebooks, configurações e depoimentos; deve ganhar modo PostgreSQL idempotente sem duplicar conteúdo.
- `backend/clerk_auth.py` usa Mongo para credenciais e reset de senha. Manter a autenticação e os cookies atuais; apenas trocar a persistência após teste de compatibilidade.
- Uploads/arquivos e pagamentos externos não devem ser migrados nem alterados sem inventário adicional. Integrações Mailchimp, Sheets e Notion usam as coleções `settings` e `ebooks` em parte dos fluxos.
- Datas devem permanecer timezone-aware em UTC; IDs existentes devem ser preservados.

## Ordem segura de execução

1. Criar schema SQLAlchemy/Alembic em branch de desenvolvimento e testar contra branch Neon isolada, não contra `production`.
2. Implementar repositórios PostgreSQL por recurso e migrar cada router com testes de contrato, sem remover o adaptador Mongo durante a transição.
3. Implementar exportador Mongo somente leitura e importador idempotente, preservando IDs, contagens e timestamps. Ainda não há cópia de dados executada nem reconciliação.
4. Comparar contagens por coleção, IDs, campos obrigatórios, totais e amostras de documentos; registrar relatório sem dados pessoais.
5. Rodar testes de autenticação administrativa, reset, catálogo, editor do site, contato, depoimentos, histórico do assistente, permissões e integrações.
6. Configurar `DATABASE_URL` (pooler) para tráfego da aplicação e URL direta separada para Alembic/migrações. Armazenar ambas apenas nos ambientes secretos da Vercel.
7. Fazer deploy Preview e smoke tests. Só depois de aprovação explícita, planejar corte para Production.
8. Manter MongoDB e backup íntegros durante período de observação. Não excluir/desativar Mongo sem autorização explícita após validação.

## Critérios de aceite

- CI backend atual: compilação Python e testes de contratos dos modelos/repositórios aprovados na execução #103. Build frontend e testes ponta a ponta ainda pendentes.
- As rotas de catálogo, configurações, contato, depoimentos, dashboard, histórico do assistente e sincronização Sheets possuem caminhos condicionais para Neon; Mongo permanece como padrão.
- O lifespan FastAPI verifica Neon quando o modo PostgreSQL é explicitamente ativado e encerra o engine no shutdown.
- Backend importa e inicia com PostgreSQL sem depender de Mongo para rotas migradas.
- Testes de CRUD, filtros, paginação/ordenação, contadores e operações atômicas aprovados.
- Testes de autenticação e autorização aprovados.
- Reconciliação de dados sem divergências não explicadas.
- Preview Vercel funcional ponta a ponta.
- Mongo permanece disponível para rollback até autorização de corte final.
