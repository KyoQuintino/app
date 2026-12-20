# Mapeamento de dados MongoDB -> Supabase

Documento de planejamento. **Não aplicar migração de dados nem alterar o banco remoto com base neste rascunho.**

## Coleções atuais encontradas no backend

| MongoDB | Uso identificado | Situação no Supabase |
|---|---|---|
| ebooks | Catálogo, preço, capa, categoria, destaque, views e clicks | public.ebooks existe, mas faltam campos do contrato atual |
| users | Papel associado ao ID Clerk e e-mail | public.profiles existe, mas a chave é FK para auth.users; IDs Clerk não podem ser copiados como UUIDs |
| settings | Configurações globais e vídeos | Sem tabela equivalente |
| contact_messages | Formulários de contato e estado lido/não lido | Sem tabela equivalente |
| testimonials | Depoimentos e avaliação | Sem tabela equivalente |
| chat_sessions | Histórico da conversa com assistente | Sem tabela equivalente |
| status_checks | Verificação operacional | Sem tabela equivalente; avaliar se precisa persistir |

## Diferenças do catálogo

O modelo atual do backend (backend/models/ebook.py) inclui age_range, synopsis, file_format, price em unidade monetária, hotmart_url, featured, on_sale, sale_price, views e clicks.

A tabela public.ebooks atualmente possui price_cents, status, language, cover_tone, entre outros, mas não possui todos os campos acima. Não mapear preço sem conversão explícita: price em reais deve ser convertido para centavos (price_cents) com arredondamento decimal seguro. featured não equivale a status; são conceitos diferentes.

## Identidade e permissões

- O backend atual usa Clerk e grava users.user_id com o ID do Clerk.
- public.profiles.id referencia auth.users.id (UUID).
- Nunca copiar o ID Clerk para profiles.id nem associar compras a uma conta apenas pelo e-mail sem processo verificado.
- Papel administrativo deve ser atribuído por operação controlada no servidor/banco, nunca por user_metadata editável pelo usuário.
- A sessão administrativa legada site-admin precisa de uma estratégia explícita antes da troca.

## Proposta de próxima migração de schema

Depois de revisar este mapeamento e os campos de cada rota, preparar uma migration versionada para:
1. adicionar campos de catálogo que realmente são usados pela API;
2. criar tabelas para configurações, mensagens, depoimentos e sessões do assistente;
3. definir índices e RLS por operação (público, usuário autenticado, admin);
4. manter colunas/IDs legados para reconciliação e rollback.

A proposta deverá ser revisada antes de aplicar no Supabase. Nenhuma tabela remota foi criada ou modificada nesta etapa.