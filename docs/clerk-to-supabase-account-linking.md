# Plano de vinculação de contas — Clerk → Supabase

Status: planejamento; nenhuma conta ou compra foi migrada.

## Objetivo

Permitir que cada pessoa prove que controla a conta antiga do Clerk e a nova conta Supabase antes de associar os identificadores. O login Clerk continua sendo a fonte de autenticação até a conclusão dos testes e da mudança gradual.

## O que não fazer

- Não associar contas somente porque os endereços de e-mail são iguais.
- Não confiar em e-mail ou ID enviado pelo navegador sem validar os dois tokens no servidor.
- Não copiar IDs Clerk para `auth.users.id` ou `public.profiles.id`: são identificadores de sistemas diferentes.
- Não atribuir papel `admin` a partir de `user_metadata`, do e-mail ou de dados editáveis pelo cliente.
- Não mover compras, arquivos ou progresso de leitura antes de confirmar a vinculação.
- Não colocar chave `service_role`/secret no frontend, em variáveis `VITE_*`, logs ou commits.

## Fluxo recomendado de vinculação

1. A pessoa continua autenticada no Clerk e inicia explicitamente a migração de sua conta.
2. O backend valida a sessão Clerk usando a integração atual e obtém o ID Clerk diretamente do token verificado.
3. A pessoa autentica na conta Supabase que deseja vincular. Preferir fluxo de confirmação de e-mail/OTP ou senha com sessão válida; não aceitar apenas o endereço digitado.
4. O backend valida o JWT Supabase com `require_supabase_user` e obtém o UUID do claim `sub`.
5. O backend verifica se o ID Clerk e o UUID Supabase ainda não estão associados a outras contas.
6. Se não houver conflito, registra a associação de forma transacional e idempotente em uma tabela privada, com data, origem e estado da operação.
7. Somente depois de validar a associação, planejar a transferência das referências de compras, progresso e arquivos. Cada conjunto deve ter contagem antes/depois e trilha de auditoria.
8. Se houver conflito, e-mail não confirmado, mais de uma conta possível ou perda de acesso ao Clerk, interromper a operação e encaminhar para recuperação assistida. Não tentar adivinhar a conta correta.

## Estrutura de dados a avaliar (não aplicada)

Uma tabela em schema não exposto, por exemplo `private.account_identity_links`, pode conter:

- `id`: UUID gerado pelo banco;
- `legacy_provider`: valor fixo `clerk`;
- `legacy_user_id`: ID Clerk, único por provedor;
- `supabase_user_id`: UUID com FK para `auth.users(id)`, também único;
- `status`: `pending`, `verified`, `conflict` ou `revoked`;
- `verified_at`, `created_at`, `updated_at`;
- `verification_method` e um identificador de auditoria sem tokens ou segredos.

A tabela deve ficar fora dos schemas expostos pela API. A escrita deve ocorrer somente no backend confiável, após validar as duas sessões. Usuários não podem definir seu próprio vínculo nem alterar o status diretamente.

## Senhas e sessões

Não transportar tokens Clerk para Supabase nem armazenar tokens de sessão no registro de vínculo. Não assumir que hashes de senha do provedor antigo podem ser importados com segurança ou compatibilidade. Se não existir um caminho oficial e validado de importação de credenciais, cada usuário deve definir/recuperar a senha no Supabase ou usar um método de autenticação confirmado.

## Compras e permissões

- Manter os IDs originais em colunas de auditoria durante a fase de transição.
- Não mudar o proprietário de compras até o vínculo estar `verified`.
- Fazer a reconciliação em transação, com verificação de duplicidade e totais.
- O papel padrão é sempre `user`.
- A promoção do administrador inicial deve ser uma operação separada, executada por canal administrativo confiável e auditável.
- Não usar `user_metadata` como fonte de autorização; os papéis devem vir de dados controlados no banco/servidor.

## Testes obrigatórios antes do corte

1. Clerk válido + Supabase válido + sem vínculo anterior → associação única.
2. Clerk ausente/inválido → rejeitar.
3. Supabase ausente/inválido/expirado → rejeitar.
4. ID Clerk já associado a outro UUID → conflito sem alteração.
5. UUID Supabase já associado a outro ID Clerk → conflito sem alteração.
6. Repetir a mesma solicitação → resultado idempotente, sem duplicar.
7. Tentativa de enviar papel `admin` pelo cliente → ignorada/rejeitada.
8. Falha durante reconciliação de compras → rollback completo.
9. Conta com e-mail não confirmado ou sem acesso ao login antigo → não vincular automaticamente.

## Rollout e rollback

1. Manter Clerk e o login atual ativos.
2. Implementar o fluxo de vinculação atrás de uma funcionalidade desativada por padrão.
3. Testar com contas internas de teste, sem dados reais de clientes.
4. Habilitar para um grupo pequeno e monitorar falhas e conflitos.
5. Migrar referências de dados em lotes pequenos, com backup e relatório.
6. Só considerar desligar Clerk após todos os fluxos de login, administração, compras, arquivos e recuperação terem sido validados.
7. Para rollback, reativar o fluxo Clerk e manter os vínculos registrados; não apagar IDs legados.

## Situação atual

- O adaptador `backend/supabase_auth.py` valida assinatura, emissor, audiência e expiração do JWT Supabase.
- O adaptador ainda não está conectado às rotas de produção.
- O Clerk continua sendo a autenticação ativa.
- Os testes unitários do adaptador passaram: 4 aprovados no ambiente Termux do mantenedor.
- Nenhuma tabela de vínculo foi criada e nenhum usuário/compra foi alterado.

## Referências oficiais

- Supabase Identity Linking: https://supabase.com/docs/guides/auth/auth-identity-linking
- Supabase Auth: https://supabase.com/docs/guides/auth
