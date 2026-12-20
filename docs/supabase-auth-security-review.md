# Revisão de segurança — corte de autenticação Supabase

Branch: `migration/supabase`  
Projeto: `AVKI` (`qsneiuzrwrvaenpevcvm`)  
Revisão: 2026-12-20

## Evidências verificadas em modo somente leitura

- O adaptador `backend/supabase_auth.py` valida JWT usando o JWKS do projeto, emissor `/auth/v1`, audiência `authenticated`, expiração e algoritmos ES256/RS256.
- O adaptador ainda não está ligado às rotas. Clerk continua sendo a autenticação ativa.
- O código atual de autorização em `backend/lib/roles.py` consulta a coleção MongoDB `users` e calcula os papéis a partir de dados associados ao Clerk. Há também uma sessão administrativa própria em `backend/clerk_auth.py`.
- `public.profiles` tem `id` (FK para `auth.users.id`), `display_name` e `role`, cujo default é `user` e cujo CHECK permite somente `user` ou `admin`.
- As tabelas públicas consultadas estavam vazias durante a inspeção.
- As políticas atuais de `profiles` permitem SELECT do próprio perfil ou de admin. Não foi encontrada política de INSERT/UPDATE/DELETE para utilizadores autenticados.
- A função `private.is_admin()` considera admin somente um perfil cujo `id = auth.uid()` e `role = 'admin'`.
- O trigger `private.handle_new_user()` cria perfil com papel padrão `user`. O nome pode vir de metadados do utilizador, mas esses metadados não determinam o papel.
- A função `private.owns_ebook(uuid)` considera somente compras com estado `paid` pertencentes ao utilizador autenticado.

## Decisões de segurança

1. Nunca atribuir papel admin com base em `user_metadata`, nome, e-mail enviado pelo browser ou parâmetro de frontend.
2. A promoção inicial de administrador deve ocorrer por procedimento administrativo confiável, após confirmar a identidade e a conta Supabase correta.
3. Não associar automaticamente IDs Clerk a UUIDs Supabase apenas por coincidência ou e-mail não verificado. Exigir prova de posse das contas e reconciliação de compras.
4. Manter Clerk e o fluxo administrativo atual até existir uma estratégia testada de associação de contas e um plano de rollback.
5. Não copiar chaves service-role/secret para variáveis `VITE_*`, frontend, logs ou commits.

## Próximas etapas, ainda não executadas

1. Levantar a lista de utilizadores, IDs Clerk, e-mails verificados e papéis na base Mongo, sem exportar credenciais.
2. Definir o procedimento seguro de vinculação Clerk -> Supabase Auth e tratamento de contas duplicadas/sem acesso.
3. Definir e testar o bootstrap do primeiro administrador por canal confiável.
4. Criar testes de integração para utilizador comum, administrador, utilizador sem sessão e tentativa de elevação de privilégios.
5. Migrar uma rota de leitura de baixo risco em modo compatível; depois avaliar rotas de escrita e pagamentos separadamente.

## Limites desta revisão

Foi feita somente leitura do código e das políticas/funções do Supabase. Nenhuma tabela, política, função, utilizador, compra ou dado foi alterado. Nenhuma rota foi migrada e nenhuma publicação foi feita.
