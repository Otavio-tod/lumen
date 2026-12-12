# Lumen — Fase 5 (completo)

App de notas e organização de estudos (React + Vite + Supabase).

## Como ligar (só na primeira vez)

1. **Supabase:** crie um projeto novo em supabase.com (o plano grátis permite 2 projetos, então o EnfEscala continua no dele).
2. **Banco:** no projeto, vá em **SQL Editor > New query**, cole todo o `banco.sql` e clique **Run**. Tem que aparecer "Success".
3. **Chaves:** em **Project Settings > API Keys** copie a chave *publishable* (ou a *anon*, se for o que aparecer). Em **Data API** copie a *Project URL*.
4. **Abrir:** dê dois cliques no `INICIAR.bat`. Na primeira vez ele abre o `.env` no Bloco de Notas: cole a URL e a chave, salve e feche.
5. **Login rápido (opcional):** em **Authentication > Sign In / Providers > Email**, desligue "Confirm email" pra não precisar confirmar pelo email enquanto testa.

Precisa do Node.js 20.19 ou mais novo (`node -v` no terminal para ver).

## Como atualizar de uma fase pra outra

1. Feche a janela preta do INICIAR.bat
2. Copie o seu arquivo `.env` da pasta antiga para a pasta nova (ele tem suas chaves)
3. Apague a pasta antiga (ou guarde como backup) e abra o `INICIAR.bat` da nova
4. Ele instala as bibliotecas novas sozinho (só demora na primeira vez)

O banco **não precisa** ser rodado de novo: as tabelas das notas já foram criadas na Fase 1.

## O que testar na Fase 4 e 5
- **Foco:** escolha matéria + 25/5 → Iniciar. O relógio aparece no menu lateral (e no celular) em qualquer página e na aba do navegador. "Encerrar" salva os minutos estudados. Veja o gráfico de 18 semanas.
- **Flashcards:** crie um card, clique em "Revisar", vire, e escolha Errei / Difícil / Fácil (mostra quando volta). Dentro de uma nota: selecione um texto → botão "Flashcard".
- **Hoje:** mostra a sequência de dias estudando e quantos flashcards revisar.
- **Arquivos:** arraste PDF/imagem (até 25 MB). Clique no nome para abrir dentro do app.
- **Exportar nota:** na nota, botão de download → Markdown (.md) ou PDF (na janela de impressão, escolha "Salvar como PDF").
- **App instalável + offline:** só funciona na versão final: rode `npm run build` e depois `npm run preview`. No Chrome clique em "Instalar"; no iPhone, Compartilhar → "Adicionar à Tela de Início". Sem internet você **lê** o que já abriu; para **salvar** precisa de internet. (No `npm run dev` o modo offline fica desligado, é normal.)
- Plano grátis do Supabase: 1 GB de arquivos. Dá pra muitos PDFs, mas não suba vídeos.

## O que testar na Fase 3

- [ ] **Tarefas:** escrever no "+ Adicionar tarefa" e apertar Enter
- [ ] Arrastar cartões entre A fazer / Fazendo / Feito e mudar a ordem (no celular: segure o cartão um instante antes de arrastar)
- [ ] Clicar num cartão: prazo, prioridade, matéria, excluir
- [ ] **Calendário:** criar prova/atividade, trocar Mês/Semana, setas e "Hoje"
- [ ] Prazos de tarefas aparecem no calendário (☐)
- [ ] **Hoje:** tarefas atrasadas/de hoje (clique na bolinha pra concluir) e próximos prazos

## O que testar na Fase 2

- [ ] **Matérias:** criar uma (ou usar as sugestões), trocar cor e emoji, editar, excluir
- [ ] Clicar numa matéria abre as notas só dela
- [ ] **Notas:** criar, escrever, e ver "Salvando…" virar "Salvo ✓"
- [ ] Fechar a aba e abrir de novo: o texto continua lá
- [ ] Código colorido: digite ` ```c ` + espaço (ou ` ```python `, ` ```sql `)
- [ ] Checklist, tabela, marca-texto e títulos pela barra de botões
- [ ] Tags (escreva e aperte Enter), fixar 📌, favoritar ⭐
- [ ] Lixeira: apagar, clicar em **Desfazer**, restaurar, excluir pra sempre
- [ ] **Ctrl+K** em qualquer tela: busca nas notas e nas páginas (setas + Enter)
- [ ] Página **Hoje** mostra a última nota editada

## Atalhos do editor

| Digite | Vira |
|---|---|
| `# ` / `## ` | Título / subtítulo |
| `- ` | Lista |
| `1. ` | Lista numerada |
| `[ ] ` | Checklist |
| `> ` | Citação |
| ` ```c ` | Bloco de código em C (troque `c` por `python`, `sql`, `javascript`) |
| `Ctrl+B` / `Ctrl+I` | Negrito / itálico |
| `Tab` (no código) | Recua 4 espaços |
| `Ctrl+Z` / `Ctrl+Y` | Desfazer / refazer |
| Enter 3x no fim do código | Sai do bloco de código |

## Erros comuns

| O que aparece | O que fazer |
|---|---|
| Tela "Falta ligar o Supabase" | O `.env` está vazio ou errado. Confira, salve e reabra o `INICIAR.bat` |
| "Sem conexão com o servidor" | URL do `.env` errada (tem que começar com `https://` e terminar em `.supabase.co`) |
| "Confirme seu email antes" | Confirme pelo link no email ou faça o passo 5 |
| `'npm' não é reconhecido` | Node.js não instalado. Instale e reinicie o PC |
| "Sem conexão, tentando…" no editor | A internet caiu. O app guarda o que você escreveu e tenta salvar de novo sozinho a cada 4s |
| Mudei o `.env` e nada mudou | O `.env` só é lido ao iniciar: feche a janela preta e abra o `.bat` de novo |

## Onde fica cada coisa

```
src/
  App.jsx            rotas e "quem está logado"
  index.css          cores (modo claro e escuro) e efeito de vidro
  lib/navegacao.js   lista de páginas (barra lateral e celular usam a mesma)
  lib/supabase.js    conexão com o banco
  context/           login, tema e avisos (toasts)
  components/        barra lateral, barra do celular, modal, skeleton
  components/editor/ editor de notas: botões, cores do código, linguagens
  components/PainelNota.jsx  uma nota aberta + salvamento automático
  lib/dados.js       TODAS as conversas com o banco (ler, criar, salvar, apagar)
  pages/             Login, Hoje, Matérias, Notas e a tela provisória das próximas fases
banco.sql            tabelas de TODAS as fases + segurança (RLS)
```
