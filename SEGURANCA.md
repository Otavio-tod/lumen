# Cabeçalhos de Segurança — Lumen

> **Versão:** 1.0 (Report-Only)  
> **Ambiente:** Vercel (SPA React 19 + Vite 8 + PWA)  
> **Fase atual:** `Content-Security-Policy-Report-Only` — violações aparecem no console (F12), **nada é bloqueado**.

---

## Resumo em 5 linhas

1. **CSP Report-Only** monitora (não bloqueia) scripts, estilos, imagens, conexões, iframes e workers.
2. **Headers adicionais** impedem MIME sniffing, vazamento de referrer, APIs sensíveis, downgrade HTTPS, clickjacking e vazamento cross-origin.
3. **Rewrite `/(.*)` → `/index.html`** garante que refresh em `/tarefas`, `/notas/:id` não dê 404.
4. **Hash SHA-256** no script inline do tema evita `'unsafe-inline'` em `script-src`.
5. **Próximo passo:** zerar violações no console → trocar para `Content-Security-Policy` (enforce).

---

## Cabeçalhos — O que faz, o que protege, o que pode quebrar

### Content-Security-Policy-Report-Only (CSP)

> **Agora:** só **avisa** no console (F12 → Aba Console → filtre "Content Security Policy").  
> **Depois (enforce):** **bloqueia** de verdade.

```http
default-src 'self';
script-src 'self' 'sha256-Gg9ik+8TodAJpYrpmwu8FULweKmlVvO28frTbtxGVnE=';
style-src 'self' 'unsafe-inline';
img-src 'self' blob: data:;
font-src 'self' data:;
connect-src 'self' https://*.supabase.co;
frame-src blob:;
worker-src 'self';
object-src 'none';
base-uri 'self';
form-action 'self';
frame-ancestors 'none';
manifest-src 'self'
```

| Diretiva | O que faz | O que protege | O que pode quebrar |
|----------|-----------|---------------|-------------------|
| `default-src 'self'` | Fallback: só mesma origem | Carregamento acidental de CDN/terceiros | Assets em CDN não listados nas diretivas específicas |
| `script-src 'self' 'sha256-...'` | Scripts da mesma origem + **apenas** o script do tema (hash fixo) | XSS via `<script>` injetado, `eval()`, `new Function()` | Extensões de navegador que injetam scripts (não é problema do app) |
| `style-src 'self' 'unsafe-inline'` | CSS da mesma origem + `style="..."` + `<style>` tags | Exfiltração via CSS, UI redressing parcial | **Nada conhecido** — app usa inline styles (React/Tailwind) e `<style>` no iframe de impressão |
| `img-src 'self' blob: data:` | Imagens mesma origem + `blob:` (PDF/imagem no visualizador) + `data:` (favicons) | Rastreamento por pixel, exfiltração via `<img src="evil.com">` | PDF no `<iframe src="blob:">` ou `<img src="blob:">` — **teste obrigatório** |
| `font-src 'self' data:` | Fontes mesma origem + `data:` (fontes embutidas no CSS) | Fontes de terceiros rastreando usuários | Google Fonts / CDN de fontes (não usado) |
| `connect-src 'self' https://*.supabase.co` | `fetch`, `WebSocket`, `EventSource`, `sendBeacon` só para mesma origem + Supabase | Exfiltração de dados, CSRF via fetch cross-origin | Analytics/telemetria de terceiros (não há), webhooks de saída (não há) |
| `frame-src blob:` | Permite `<iframe src="blob:...">` | Iframes maliciosos de terceiros | **CRÍTICO:** PDF no visualizador usa `blob:` — testar no Safari/Edge |
| `worker-src 'self'` | Service/Shared Workers só da mesma origem | SW malicioso de terceiros (cache poisoning) | SW criado via `blob:` (não é o caso — `/sw.js` é arquivo estático) |
| `object-src 'none'` | Bloqueia `<object>`, `<embed>`, `<applet>` (plugins legados) | Vetores via plugins (Flash, Java, PDF nativo) | **⚠️ PDF nativo no Safari/Edge antigo pode quebrar** — teste obrigatório; fallback: `object-src 'self'` |
| `base-uri 'self'` | Impede `<base href="evil.com">` | Hijacking de URLs relativas via tag `<base>` injetada | Nada — app não usa `<base>` |
| `form-action 'self'` | `<form action>` só para mesma origem | Envio de formulário para sites de terceiros | Nada: os formulários do app são tratados no próprio JavaScript |
| `frame-ancestors 'none'` | **Ninguém** pode colocar o app em `<iframe>` | Clickjacking, UI redressing, phishing via embedding | **Ignorado em Report-Only** — por isso existe `X-Frame-Options: DENY` |
| `manifest-src 'self'` | Web App Manifest só da mesma origem | Manifest malicioso (ícones, nome, start_url trocados) | Nada — manifest servido pelo Vite PWA na mesma origem |

---

### X-Content-Type-Options: nosniff
**O que faz:** Impede o navegador de "adivinhar" MIME type.  
**Protege:** Executar HTML como JS, imagem como script.  
**Pode quebrar:** Nada.

---

### Referrer-Policy: strict-origin-when-cross-origin
**O que faz:** Same-origin = URL completa; Cross-origin HTTPS→HTTPS = só origem; HTTPS→HTTP = sem referrer.  
**Protege:** Vazamento de querystrings com tokens/IDs em navegação para terceiros.  
**Pode quebrar:** Analytics que dependem de referrer completo (não há).

---

### Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
**O que faz:** Desabilita APIs não usadas. `()` = "nenhuma origem".  
**Protege:** Acesso não autorizado a hardware/dados sensíveis.  
**Pode quebrar:** Nada conhecido. O app não usa essas APIs.

---

### Strict-Transport-Security: max-age=31536000; includeSubDomains
**O que faz:** Navegador **só** acessa via HTTPS por 1 ano; cobre subdomínios.  
**Protege:** Downgrade HTTPS→HTTP, roubo de cookie em rede.  
**Sem `preload`:** domínio `vercel.app` não é seu — não pode submeter à HSTS Preload List.  
**Pode quebrar:** Nada (Vercel já força HTTPS).

---

### X-Frame-Options: DENY
**O que faz:** Ninguém pode embedar o app em `<iframe>`.  
**Protege:** Clickjacking **na fase Report-Only** (onde `frame-ancestors` é ignorado).  
**Pode quebrar:** Integrações legítimas que embedam o app (não há).

---

### Cross-Origin-Opener-Policy: same-origin
**O que faz:** `window.opener` é `null` para popups cross-origin.  
**Protege:** Spectre (vazamento cross-origin via cache), tabnabbing (`opener.location = phishing`).  
**Pode quebrar:** Popup OAuth — **não usado** (login só email/senha, PKCE).

---

### Cross-Origin-Resource-Policy: same-origin
**O que faz:** Recursos (imagens, scripts, CSS) só carregados pela mesma origem.  
**Protege:** Hotlinking com credenciais, CORB leaks.  
**Pode quebrar:** Nada (PWA/SW mesma origem).

---

## O que NÃO fica protegido

| Vetor | Por que | Mitigação |
|-------|---------|-----------|
| XSS via `dangerouslySetInnerHTML` | CSP não valida conteúdo de variáveis | TipTap sanitiza; revisar se houver uso direto |
| Roubo do login se houver XSS | O Supabase guarda a sessão no `localStorage`, que um script injetado consegue ler | Manter o CSP e não inserir HTML sem tratamento |
| Vazamento em logs de servidor | Cabeçalhos são client-side | Não logar tokens/querystrings no backend |
| Supply chain (npm malicioso) | Build-time, não runtime | `npm audit`, lockfile, dependabot |
| Clickjacking em Report-Only | `frame-ancestors` ignorado | `X-Frame-Options: DENY` cobre |
| PDF plugin nativo (Safari/Edge antigo) | `object-src 'none'` pode bloquear | Testar; fallback: `object-src 'self'` |

---

## Checklist de Teste (Report-Only)

> **Sem endpoint de relatório** → "zero violações" = **testar cada item com o Console aberto (F12 → Console → filtre "Content Security Policy")**.

| # | Ação | Esperado | [ ] |
|---|------|----------|-----|
| 1 | Acessar `/` (tela de login) | Sem erros CSP | [ ] |
| 2 | Login email/senha → redirect para `/` | Sem erros CSP | [ ] |
| 3 | Sair (logout) → volta para `/` | Sem erros CSP | [ ] |
| 4 | Alternar tema (claro/escuro) | Hash do script bate; sem violação `script-src` | [ ] |
| 5 | Navegar `/tarefas` → **F5 (refresh)** | Rewrite funciona (não 404); sem CSP errors | [ ] |
| 6 | Navegar `/notas/123` → **F5** | Rewrite funciona; sem CSP errors | [ ] |
| 7 | **Arquivos** → upload PDF → clicar para abrir | `iframe src="blob:..."` renderiza PDF; sem `frame-src`/`object-src` errors | [ ] |
| 8 | **Arquivos** → upload imagem → clicar para abrir | `<img src="blob:...">` carrega; sem `img-src` error | [ ] |
| 9 | Upload novo arquivo (PDF/imagem) | `fetch` para Supabase ok; sem `connect-src` error | [ ] |
| 10 | Em nota, clicar **Imprimir** | Janela abre com estilos; `<style>` no iframe não viola `style-src` | [ ] |
| 11 | Instalar PWA (prompt "Instalar") → abrir instalado | SW registra; `worker-src 'self'` ok | [ ] |
| 12 | Offline (DevTools → Network → Offline) → abrir app | App carrega do cache; SW funciona | [ ] |
| 13 | Navegar todas as rotas (`/materias`, `/calendario`, `/flashcards`, `/foco`) | Sem erros CSP | [ ] |
| 14 | Console (F12) **sem violações CSP** após rota completa | Zero linhas "Content Security Policy" no console | [ ] |
| 15 | Tentar embedar em `<iframe>` local (arquivo HTML de teste) | `X-Frame-Options: DENY` bloqueia (Network → Response Headers) | [ ] |

**Navegadores-alvo:** Chrome/Edge (últimos 2), Firefox (últimos 2), **Safari macOS/iOS (últimos 2 — crítico para PDF/plugin)**.

---

## Quando e Como Trocar para Enforce

**Quando:** Console zerar violações por **1 semana em produção** (ou após validar Checklist acima em staging/preview).

**Como (um commit, um deploy):**

1. No `vercel.json`:
   - Renomeie a chave: `"Content-Security-Policy-Report-Only"` → `"Content-Security-Policy"`
   - Mantenha o `X-Frame-Options` (não atrapalha e ajuda navegadores antigos).
   - Mantenha todos os demais headers iguais.
2. `git add vercel.json && git commit -m "segurança: CSP enforce + remove X-Frame-Options"`
3. Push na main (Vercel publica automático).
4. Monitore 48h (console usuários, Sentry/LogRocket se houver).
5. Se quebrar: **revert imediato** (ver abaixo).

---

## Como Desfazer (Rollback Imediato)

```bash
# Opção 1: Revert do commit (recomendado — mantém histórico)
git revert HEAD
git push origin main

# Opção 2: Se já fez outros commits depois
git revert <hash-do-commit-do-csp-enforce>
git push origin main

# Opção 3: Editar vercel.json e voltar para Report-Only (mais rápido se só você mexeu)
# No vercel.json:
#   - "Content-Security-Policy" → "Content-Security-Policy-Report-Only"
git add vercel.json && git commit -m "segurança: rollback para Report-Only" && git push
```

> **Dica:** Mantenha branch `seguranca-csp-report-only` para comparar.

---

## Premissas (o que assumi — não testei tudo)

- **Testado fora da Vercel, com o CSP bloqueando e sem login:** abertura da tela de login (inclusive acessando `/tarefas`), registro do service worker, imagem via `blob:` e estilo de impressão, sem erros no console.
- **NÃO testado:** login de verdade e telas após o login, **PDF real no iframe**, **upload**, e o **ambiente Vercel** (cabeçalhos de resposta, rewrites, cache).
- **Não afirme** que algo além do listado acima foi testado.
- Hash do script inline do tema **não muda** (código estático no `index.html`).
- Supabase: só REST Auth + Database (`https://*.supabase.co`); **sem Realtime, sem Edge Functions**.
- Login: **só email/senha** (`signInWithPassword`); **sem OAuth, sem popup**.
- PWA: `vite-plugin-pwa` com `registerType: 'autoUpdate'`; SW servido como `/sw.js` (mesma origem).
- Permissões: o app **não usa** câmera, microfone, geolocalização nem pagamento.
- `object-src 'none'` **pode quebrar PDF nativo no Safari/Edge antigo** — aceito com monitoramento; fallback documentado.
- `'unsafe-inline'` em `style-src` **necessário hoje** (React inline styles + `<style>` no iframe de impressão); dívida técnica documentada.
- Sem endpoint de relatório CSP → dependência de teste manual no console.

---

## Links Oficiais (só os que tenho certeza)

| Tópico | Link |
|--------|------|
| Vercel Headers | https://vercel.com/docs/projects/project-configuration#headers |
| CSP MDN | https://developer.mozilla.org/docs/Web/HTTP/CSP |
| CSP Diretivas | https://developer.mozilla.org/docs/Web/HTTP/Headers/Content-Security-Policy |
| `frame-ancestors` vs `X-Frame-Options` | https://developer.mozilla.org/docs/Web/HTTP/Headers/X-Frame-Options |
| `Permissions-Policy` | https://developer.mozilla.org/docs/Web/HTTP/Headers/Permissions-Policy |
| `COOP` / `CORP` | https://developer.mozilla.org/docs/Web/HTTP/Headers/Cross-Origin-Opener-Policy |
| HSTS | https://developer.mozilla.org/docs/Web/HTTP/Headers/Strict-Transport-Security |
| `Report-Only` behavior | https://w3c.github.io/webappsec-csp/#report-only-mode |
| Hash-source (`sha256-`) | https://developer.mozilla.org/docs/Web/HTTP/Headers/Content-Security-Policy/script-src#hash-sources |
| `blob:` URLs | https://developer.mozilla.org/docs/Web/API/URL/createObjectURL |

---

*Documento vivo — atualize na Fase 2 (Enforce) e a cada mudança de stack.*