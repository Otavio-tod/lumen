# Lumen

App web para organizar os estudos em um só lugar.

## Para que serve

Criei o Lumen para guardar anotações, materiais de aula e a rotina da faculdade sem espalhar tudo em vários aplicativos.

## Histórico de mudanças

Tudo o que foi alterado no projeto está em [MUDANCAS.md](MUDANCAS.md), com a mais nova no topo.

## Funcionalidades

- Matérias
- Notas com editor de texto
- Busca rápida (Ctrl+K)
- Tarefas em quadro Kanban
- Calendário
- Flashcards
- Modo foco com Pomodoro
- Envio de arquivos
- Escolha de tema

## Telas

Prints com dados de exemplo.

![Tela Hoje](prints/hoje.png)
![Notas](prints/notas.png)
![Calendário](prints/calendario.png)

## Tecnologias

- **React** e **Vite**: interface
- **Supabase**: login, banco de dados (PostgreSQL) e arquivos

## Segurança

- Row Level Security (RLS) ligado nas tabelas: cada usuário acessa apenas os próprios dados
- Arquivos em bucket privado
- Chaves no arquivo `.env`, que não vai para o repositório

## Como foi feito

Projeto construído em 5 fases, com o apoio de inteligência artificial (Claude) na geração do código. Fiz a configuração do Supabase, os testes de cada fase e a checagem das regras de segurança. Sou estudante de Engenharia de Software e uso o projeto para aprender.

## Como rodar

1. Instale o [Node.js](https://nodejs.org)
2. Instale as dependências:

```bash
npm install
```

3. Crie um projeto no Supabase e execute o `banco.sql` no SQL Editor
4. Copie o `.env.example` para `.env` e preencha a URL e a chave do seu projeto
5. Inicie o app:

```bash
npm run dev
```
