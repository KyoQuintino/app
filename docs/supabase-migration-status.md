# Migração gradual para Supabase — KyoQuintino/app

Branch de trabalho: `migration/supabase`
Projeto Supabase: `AVKI` (`qsneiuzrwrvaenpevcvm`)

## Estado confirmado

- O frontend já declara `@supabase/supabase-js` nas dependências.
- O build Vite e o `tsc -b` foram executados pelo mantenedor no Termux; o build terminou com aviso de chunk acima de 500 kB, sem falha.
- O backend ainda usa MongoDB/Motor em `backend/lib/db.py`.
- A autenticação atual ainda usa Clerk em `backend/clerk_auth.py` e `backend/lib/roles.py`. A página administrativa tem ainda uma sessão administrativa própria.
- O Supabase contém as tabelas `profiles`, `ebooks`, `ebook_files`, `purchases` e `reading_progress`; todas estão vazias na inspeção realizada.
- O backend atual também depende de coleções Mongo que ainda não têm equivalentes no Supabase: `settings`, `contact_messages`, `chat_sessions`, `testimonials`, `users` e `status_checks`.
- O bucket `ebook-files` é privado.
- Não existem Edge Functions neste projeto.

## O que foi preparado nesta etapa

- `src/types/database.types.ts`: tipos gerados a partir do schema remoto atual.
- `src/lib/supabase.ts`: cliente Supabase opcional, sem substituir a API nem o login existentes.
- `.env.example`: nomes das variáveis públicas necessárias ao frontend.

O cliente é opcional de propósito: sem as variáveis públicas, a aplicação continua no fluxo atual. Não foi feita troca de autenticação, alteração de rotas, migração de dados nem mudança no banco nesta etapa.

## Diferenças que precisam ser resolvidas antes da troca

1. **Identidade:** Clerk usa IDs próprios; Supabase Auth usa UUIDs em `auth.users`. É necessário planejar associação/migração de contas e recuperação de acesso sem atribuir compras à pessoa errada.
2. **Catálogo:** o backend atual espera campos como `age_range`, `synopsis`, `file_format`, `price`, `hotmart_url`, `featured`, `views` e `clicks`. A tabela Supabase `ebooks` não contém todos esses campos e usa `price_cents` e `status`.
3. **Painel e conteúdo:** settings, mensagens, chat, depoimentos e papéis de usuários ainda dependem do MongoDB.
4. **Pagamentos:** confirmar o fluxo real de checkout/webhook e a fonte de verdade de compras antes de mudar qualquer gravação.
5. **Arquivos:** manter o bucket privado e testar autorização de leitura para comprador e administrador.

## Sequência segura

1. Validar o cliente Supabase no frontend sem ativar login novo.
2. Desenhar/aprovar o schema complementar e as políticas RLS para as coleções que faltam.
3. Implementar autenticação Supabase no backend em modo compatível, preservando Clerk durante a transição.
4. Migrar e reconciliar dados com contagens e IDs legados; não apagar o MongoDB.
5. Testar catálogo, painel, permissões, compras e arquivos em preview.
6. Só depois de aprovação explícita, ativar o novo fluxo e planejar desligamento do Clerk/MongoDB.

## Variáveis

No ambiente do frontend, configurar `VITE_SUPABASE_URL` e `VITE_SUPABASE_PUBLISHABLE_KEY` usando a chave publishable do projeto. Nunca expor service-role, secret key, senha do banco ou segredo Stripe no frontend.

## Limites desta etapa

Não foi executado build/TypeScript pelo agente nesta alteração. Não foi executado `supabase db pull`, não foram alteradas tabelas remotas e não houve migração de dados. O site publicado e a branch principal permanecem intactos.

## Adaptador de autenticação backend preparado

- `backend/supabase_auth.py` adiciona validação de JWT Supabase via JWKS do projeto, verificando assinatura, emissor, audiência `authenticated` e expiração.
- O adaptador aceita somente `Authorization: Bearer`; não confia em `user_metadata` para permissões administrativas.
- `SUPABASE_URL` foi documentada em `backend/.env.example`.
- **Ainda não está ligado às rotas existentes.** Clerk continua sendo o fluxo ativo e as permissões administrativas continuam sob o mecanismo atual. Isso evita bloquear usuários durante a transição.
- O backend ainda não foi configurado com uma chave secreta Supabase nem com acesso administrativo ao banco. Não colocar service-role/secret em variáveis do frontend.

Próximo passo técnico: definir a fonte de verdade de papéis em `profiles` e uma estratégia de associação das contas Clerk existentes com UUIDs Supabase, então adicionar testes e migrar uma rota protegida de cada vez.

## Continuação — testes e mapeamento

- `backend/tests/test_supabase_auth.py` adiciona testes unitários sem rede para validar configuração ausente, exigência de Bearer token e parâmetros de validação de issuer/audience/algoritmos.
- `docs/mongo-to-supabase-data-mapping.md` registra as coleções Mongo atuais, diferenças de schema e cuidados para IDs Clerk, UUIDs Supabase, papéis e preços em centavos.
- O schema remoto foi apenas consultado em modo leitura nesta etapa. Não foram criadas tabelas, não houve alteração de dados e nenhuma rota foi redirecionada.
- Os testes ainda precisam ser executados no ambiente do projeto. O adaptador continua isolado até os testes passarem e a estratégia de associação de contas ser aprovada.

## Vinculação de identidades — primeira implementação isolada

- `backend/account_linking.py` valida os dois tokens no backend: sessão Clerk e sessão Supabase.
- Os identificadores são extraídos exclusivamente dos claims `sub` já verificados; e-mail não é usado como prova de identidade.
- `backend/tests/test_account_linking.py` cobre ausência de token, subjects ausentes e retorno dos dois IDs verificados.
- O helper não cria vínculo, não grava dados e não altera compras. Ainda não há endpoint exposto nem ativação por feature flag.
- A persistência segura depende de uma tabela privada e operação transacional no Supabase, ainda não criada. Essa alteração de banco deve ser revisada antes de aplicar.
- Os novos testes precisam ser executados no Termux; o agente não tem acesso ao terminal do aparelho e não pode afirmar que passaram.
