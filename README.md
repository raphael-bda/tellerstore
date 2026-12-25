# tellerstore

Catálogo responsivo de revenda construído com React, TypeScript, Tailwind CSS v4 e Supabase.

## Desenvolvimento

```bash
npm install
Copy-Item .env.example .env.local
npm run dev
```

Sem Supabase configurado, a vitrine permanece vazia até que os primeiros anúncios sejam publicados pelo painel administrativo.

## Supabase

1. Crie um projeto Supabase e execute `supabase/schema.sql` no SQL Editor.
2. Crie um usuário em Authentication > Users com uma senha definida diretamente no Supabase. A conta deve receber `app_metadata.role = "admin"` por operação confiável no servidor ou pelo painel administrativo do Supabase. Não use `user_metadata` para autorizar ações.
3. Configure `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` e `VITE_ADMIN_EMAIL` em `.env.local`. `VITE_ADMIN_EMAIL` deve ser o e-mail da conta administrativa; no site, o login correspondente é `teller`. A senha é digitada no formulário e nunca fica no código ou nas variáveis públicas.
4. Reinicie o servidor. O catálogo lê os anúncios reais do banco e o painel autenticado permite cadastrar, editar, atualizar status, excluir e destacar. Imagens e GIFs animados (até 5 MB) podem ser enviados por arquivo, URL ou colagem com `Ctrl+V`; os GIFs continuam animados na vitrine.

O catálogo é público para leitura; as políticas RLS restringem escrita e gerenciamento de imagens a usuários com `app_metadata.role = "admin"`. Somente essa conta vê as abas administrativas e pode adicionar, editar ou excluir Pokémon/anúncios. Nunca exponha a chave `service_role` no frontend.

## Compra

Anúncios reais abrem `wa.me` com nome, código e preço preenchidos. Checkout e pagamento não são processados pelo site.