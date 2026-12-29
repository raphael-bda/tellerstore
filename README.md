# tellerstore

Catálogo responsivo de revenda construído com React, TypeScript, Tailwind CSS v4 e Supabase.

## Páginas e ferramentas

- As páginas têm URLs próprias: `/`, `/catalogo`, `/categorias`, `/categorias/<slug>`, `/produto/<id>`, `/como-comprar`, `/contato` e `/admin`.
- Em **Painel admin > Ferramentas**, o texto do WhatsApp é montado com todos os produtos disponíveis (`status = available` e estoque maior que zero), incluindo detalhes, categorias e preços. O admin pode editar o título e a frase de pagamento, copiar a mensagem ou abri-la no WhatsApp.
- Para anúncios em promoção, informe o preço original maior que o preço atual. A mensagem exportada usará “De ... por ...”.

## Desenvolvimento

```bash
npm install
Copy-Item .env.example .env.local
npm run dev
```

Sem Supabase configurado, a vitrine permanece vazia até que os primeiros anúncios sejam publicados pelo painel administrativo.

## Supabase

1. Crie um projeto Supabase e execute `supabase/schema.sql` no SQL Editor. Para o banco já existente da loja, execute uma vez `supabase/migrations/20261229_add_original_price.sql` antes de cadastrar/editar anúncios ou usar preços promocionais.
2. Crie um usuário em Authentication > Users com uma senha definida diretamente no Supabase. A conta deve receber `app_metadata.role = "admin"` por operação confiável no servidor ou pelo painel administrativo do Supabase. Não use `user_metadata` para autorizar ações.
3. Configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` e `VITE_ADMIN_EMAIL` em `.env.local`. `VITE_ADMIN_EMAIL` deve ser o e-mail da conta administrativa; no site, o login correspondente é `teller`. A senha é digitada no formulário e nunca fica no código ou nas variáveis públicas.
4. Reinicie o servidor. O catálogo lê os anúncios reais do banco e o painel autenticado permite cadastrar, editar, atualizar status, excluir e destacar. Imagens e GIFs animados (até 5 MB) podem ser enviados por arquivo, URL ou colagem com `Ctrl+V`; os GIFs continuam animados na vitrine.

O catálogo é público para leitura; as políticas RLS restringem escrita e gerenciamento de imagens a usuários com `app_metadata.role = "admin"`. Somente essa conta vê as abas administrativas e pode adicionar, editar ou excluir Pokémon/anúncios. Nunca exponha a chave `service_role` no frontend.

## Compra

Anúncios reais abrem `wa.me` com nome, código e preço preenchidos. Checkout e pagamento não são processados pelo site.