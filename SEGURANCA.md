# Segurança do Lumen

Nenhum sistema tem risco zero. Esta lista reduz o risco e precisa ser revista quando o app mudar.

## No código
- `vercel.json`: cabeçalhos de segurança, incluindo CSP (só roda código do próprio app e só conversa com o Supabase).
- `banco.sql`: RLS em todas as tabelas, Storage privado com limite de tamanho e tipo.
- Sair ou perder a sessão apaga a cópia offline dos dados.
- Upload de SVG recusado.

## Nos painéis (conferir à mão)
- Supabase: cadastro de novos usuários desligado; RLS ligado; senha forte e verificação em duas etapas na conta.
- GitHub e Vercel: verificação em duas etapas; alertas do Dependabot e secret scanning ligados.
- Nunca colocar a chave `service_role` ou `sb_secret_` no app nem no repositório.

## Limites conhecidos
- O login fica guardado no navegador; quem tiver o aparelho desbloqueado tem acesso.
- A cópia offline fica no aparelho enquanto a sessão estiver ativa.
- `npm audit` aponta avisos moderados em ferramentas de build (vite-plugin-pwa).

## Se o app quebrar por causa do CSP
No `vercel.json`, troque `Content-Security-Policy` por `Content-Security-Policy-Report-Only` e publique.
