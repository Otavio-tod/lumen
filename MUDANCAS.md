# Mudanças do Lumen

Aqui fica o histórico de tudo que foi alterado no projeto. **A entrada mais nova fica no topo.**

Regra: toda mudança no código ganha uma entrada aqui (quem mexeu escreve) e o código novo
vem com comentários em português explicando o que faz.

Formato de cada entrada:

```text
## AAAA-MM-DD — título curto (commit)
- O que mudou:
- Arquivos alterados:
- Por que mudou:
- Como testar:
- Cuidados:
- Conferido: (o que foi testado de verdade e o que NÃO foi)
```

---

## 2026-12-23 — prints do app no README

- O que mudou: o README ganhou a seção "Telas" com 3 prints (Hoje, Notas e Calendário).
- Arquivos alterados: `README.md`, `MUDANCAS.md`, `prints/` (3 imagens novas).
- Por que mudou: para quem abre o GitHub ver o app sem precisar de login.
- Como testar: abrir a página do repositório e rolar até "Telas".
- Cuidados: os dados dos prints são inventados.
- Conferido: os 3 prints foram abertos um por um; o app rodou localmente com respostas simuladas, sem acessar o Supabase real. Nenhum código do app mudou.

## 2026-12-23 — Extras: sombra do carrossel, check de concluir maior e busca mais segura

- **O que mudou:**
  1. **Sombra do carrossel "Suas matérias" (Hoje):** a faixa que rola cortava a sombra dos cards com uma linha reta embaixo. Ganhou folga em cima e embaixo, com margem negativa igual, então o espaçamento da página não muda.
  2. **Check de concluir tarefa (Hoje e Foco):** no celular o círculo continua com 20 px, mas a área que reage ao toque passou para uns 40×34 px (elemento `before` invisível) e o espaço entre as linhas aumentou. No PC nada mudou.
  3. **Busca do Ctrl+K:** em vez de um `.or()` com o texto digitado montado dentro do filtro, agora são duas buscas simples (`.ilike` no título e `.ilike` no texto), juntadas sem repetir, mais recentes primeiro, máximo 8.
- **Arquivos alterados:** `src/components/PainelInicio.jsx`, `src/pages/Hoje.jsx`, `src/pages/Foco.jsx`, `src/lib/dados.js`
- **Por que mudou:** acabamento visual, botão difícil de tocar e deixar a busca sem nenhum texto do usuário na sintaxe do filtro.
- **Como testar:** Hoje no celular (rolar o carrossel e ver a sombra), tocar um pouco ao lado do círculo de uma tarefa, e buscar uma palavra de uma nota no Ctrl+K.
- **Cuidados:** a busca agora faz 2 pedidos ao banco em vez de 1 (a regra `so_o_dono` continua valendo nos dois). Linhas muito juntas podem disputar o toque nas bordas da área.
- **Conferido:** lint 29 avisos e 0 erros (igual ao `main`), build ok. Sombra comparada antes/depois por imagem e altura da página igual. Check testado por ponto de toque (40 px de largura no celular, PC igual). Busca: 2 pedidos, sem `or=`, nota encontrada, 0 erros. NÃO testado no Supabase real nem em celular de verdade.

---

## 2026-12-23 — Etapa D: abas para as colunas de Tarefas no celular

- **O que mudou:** no celular (abaixo de `md`, 768 px) aparece uma barra com 3 abas (A fazer, Fazendo, Feito) e a contagem de cada uma, acima do quadro. Tocar numa aba rola até a coluna; deslizar o dedo muda a aba destacada sozinha (usa `IntersectionObserver`, que só observa). No PC nada muda: as abas ficam escondidas e as 3 colunas continuam lado a lado.
- **Arquivos alterados:** `src/pages/Tarefas.jsx`
- **Por que mudou:** no celular não era óbvio que existiam mais colunas ao lado.
- **Como testar:** abrir Tarefas no celular, tocar em "Feito", deslizar de volta e ver a aba mudar. Arrastar um cartão no PC.
- **Cuidados:** o `dnd-kit` (arrastar cartões) não foi alterado. A única mudança na coluna foi o atributo `data-coluna`. A rolagem das abas respeita "reduzir movimento" do sistema.
- **Conferido:** lint sem avisos novos e 0 erros, build ok, abas com 40 px de altura, aba certa ao tocar e ao deslizar (360 e 390 px), sem barra horizontal na página, 0 erros no console, arrastar com o mouse no PC ainda move o cartão. NÃO testado arrastar com o dedo em celular de verdade.

---

## 2026-12-23 — Etapa C: cards de matéria mais baixos no celular

- **O que mudou:** no celular (abaixo de `sm`, 640 px) o card de matéria passou de 203 px para 135 px de altura. Ícone, nome com a contagem e os botões Editar/Excluir ficam numa linha só (grade de 3 colunas). Padding do card 20 → 16 px e espaço acima de "+ Tarefa" menor. Do `sm` para cima o card é igual ao de antes.
- **Arquivos alterados:** `src/pages/Materias.jsx`
- **Por que mudou:** só cabiam 3 cards por tela no celular.
- **Como testar:** abrir Matérias no celular (ou janela estreita) e comparar com a janela larga.
- **Cuidados:** nomes muito longos aparecem cortados com "…" no celular. Os botões continuam com 40×40 px de área de toque.
- **Conferido:** lint 29 avisos e 0 erros (igual ao `main`), build ok, altura medida em 360/390/639/640/1024/1366 px, sem barra horizontal, clique no card abre as notas, campo de "+ Tarefa" abre sem crescer o card. NÃO testado em celular de verdade.

---

## 2026-12-21 — Foto de perfil, bio e tema só nas Configurações

- **O que mudou:** foto de perfil e bio em Configurações; a foto aparece na barra lateral. O seletor de tema saiu do menu e ficou só em Configurações.
- **Arquivos alterados:** `src/lib/perfil.js`, `src/components/Avatar.jsx` (novos); `Configuracoes.jsx`, `Sidebar.jsx`, `BottomNav.jsx`
- **Por que mudou:** começar o perfil do site.
- **Como testar:** enviar uma foto, salvar a bio, recarregar a página.
- **Cuidados:** a foto é reduzida para 256px e fica na pasta privada do Storage. Se um dia o perfil for público, precisa de tabela própria e novas regras.
- **Conferido:** build ok, envio de foto e de bio testados com Supabase de mentira. NÃO testado no Supabase real.

## 2026-12-21 — Configurações e Baixar app

- **O que mudou:** telas novas "Configurações" (tema, cor principal, menos animações, mostrar o Lume, meta semanal, nome, senha, cópia offline) e "Baixar app" (botão de instalar e passo a passo). Acesso pelos três pontinhos no computador e pelo "Mais" no celular.
- **Arquivos alterados:** `src/pages/Configuracoes.jsx`, `src/pages/Baixar.jsx`, `src/components/Bloco.jsx`, `src/lib/preferencias.js`, `src/lib/instalar.js` (novos); `App.jsx`, `main.jsx`, `Sidebar.jsx`, `BottomNav.jsx`, `Lume.jsx`, `index.css`
- **Por que mudou:** instalar como app e deixar a pessoa ajustar o site.
- **Como testar:** abrir as duas telas, trocar a cor e o tema, desligar o Lume, instalar.
- **Cuidados:** o botão de instalar só aparece quando o navegador libera. Preferências ficam salvas em cada aparelho.
- **Conferido:** build ok e telas abertas com dados de exemplo. NÃO testado: instalação em aparelho real, troca de nome e de senha no Supabase de verdade.

## 2026-12-21 — Segurança

- **O que mudou:** cabeçalhos de segurança ligados (vieram do branch `vercel-seguranca`, agora bloqueando de verdade); cópia offline apagada quando a sessão acaba; SVG recusado no envio; limites de tamanho e tipo no `banco.sql`; novo `SEGURANCA.md`.
- **Arquivos alterados:** `vercel.json`, `SEGURANCA.md`, `banco.sql`, `src/context/AuthContext.jsx`, `src/pages/Arquivos.jsx`
- **Por que mudou:** revisão de segurança antes de usar como app no celular.
- **Como testar:** usar todas as telas, abrir um PDF e uma imagem em Arquivos, sair e entrar.
- **Cuidados:** os limites do Storage só valem depois de rodar o trecho novo no SQL Editor do Supabase. Se algo parar de carregar, veja o `SEGURANCA.md`.
- **Conferido:** build ok; todas as telas, uma imagem e um PDF abertos com o CSP ligado e dados de exemplo, sem violações. NÃO testado: se o PDF aparece desenhado, service worker com o CSP novo, e a Vercel com login real.

## 2026-12-21 — Correções da revisão do visual

- **O que mudou:** o XP e a sequência atualizam quando um Pomodoro termina com a tela Hoje aberta; o cartão de nível reserva espaço enquanto carrega; a barra não marca 100% antes de subir; o número de notificações ficou legível no tema escuro.
- **Arquivos alterados:** `src/pages/Hoje.jsx`, `src/components/NivelCard.jsx`, `src/components/Sidebar.jsx`, `src/components/BottomNav.jsx`
- **Por que mudou:** problemas achados na revisão.
- **Como testar:** deixar a tela Hoje aberta até um Pomodoro terminar e ver o XP subir.
- **Cuidados:** nenhum.
- **Conferido:** build ok, telas principais fotografadas com dados de exemplo sem erros, e o aviso de sessão testado no navegador. NÃO testado com dados reais.

## 2026-12-21 — Visual mais colorido na tela Hoje

- **O que mudou:** cores novas (violeta no lugar do verde-petróleo, nos modos claro e escuro), fundo com manchas suaves, cartão de nível em destaque com título por faixa de nível, barra animada e botão "Ganhar XP", cartões com tom próprio que sobem ao passar o mouse.
- **Arquivos alterados:** `src/components/NivelCard.jsx` (novo), `src/pages/Hoje.jsx`, `src/index.css`, `src/components/PainelInicio.jsx`, `src/context/ThemeContext.jsx`, `index.html`, `vite.config.js`
- **Letras e ícones:** fonte Nunito no site inteiro (pacote `@fontsource-variable/nunito`), títulos mais fortes e medalhas em SVG para os cinco níveis (`src/components/IconeNivel.jsx`; muda também `src/main.jsx` e os `package*.json`).
- **Por que mudou:** o site estava sem cor e o nível muito simples.
- **Como testar:** abrir a tela Hoje nos temas claro e escuro, no computador e no celular.
- **Cuidados:** as cores valem para o site inteiro. O Lume e o ícone continuam verdes.
- **Conferido:** build ok e fotos da tela Hoje com dados de exemplo (computador claro e celular escuro). NÃO testado com dados reais nem nas outras telas.

## 2026-12-21 — Nível e XP na tela Hoje

- **O que mudou:** a tela Hoje ganhou o cartão "Nível", com barra de progresso e quanto falta para o próximo nível. O XP soma os minutos de foco de todo o histórico.
- **Arquivos alterados:** `src/lib/dados.js` (função `totalMinutosEstudo`), `src/pages/Hoje.jsx`
- **Por que mudou:** mostrar na tela o XP calculado por `calcularNivel`.
- **Como testar:** abrir a tela Hoje, conferir o cartão, trocar de aba e voltar (o cartão não deve sumir).
- **Cuidados:** se a consulta falhar, só o cartão de nível some. Uma sessão que termina com a tela Hoje aberta só entra no XP ao entrar na tela de novo.
- **Conferido:** build ok e paginação testada com um Supabase de mentira (0, 1000 e 2500 sessões, e erro). NÃO testado no navegador com dados reais.

## 2026-12-20 — Sistema de XP e nível (função calcularNivel)

- **O que mudou:** novo arquivo `src/utils/xp.js` com a função exportada `calcularNivel(minutos)`, que converte minutos de foco em XP (1 minuto = 1 XP), devolve o nível atual, o XP já acumulado no nível e o XP necessário para o próximo nível (nível * 100). Minutos inválidos ou negativos valem 0 e são arredondados para baixo.
- **Arquivos alterados:** `src/utils/xp.js` (novo)
- **Por que mudou:** começar o item 1 do plano futuro (XP e nível) de forma isolada, sem tocar no restante do código.
- **Como testar:** importar `calcularNivel` e conferir os exemplos obrigatórios: 0 → {nivel: 1, xpNoNivel: 0, xpParaProximo: 100}; 99 → {1, 99, 100}; 100 → {2, 0, 200}; 299 → {2, 199, 200}; 300 → {3, 0, 300}. Negativo ou inválido (ex.: undefined, "abc") deve retornar nível 1 com 0 XP.
- **Cuidados:** não altera nenhum outro arquivo de código, não mexe no Supabase nem instala bibliotecas.
- **Conferido:** exemplos obrigatórios rodados com node e todos bateram. Não testado no navegador.

## 2026-12-20 — Funções do Lume documentadas no código (só comentários)

- **O que mudou:** as funções do Lume, das frases e da meta semanal ganharam documentação no padrão JSDoc: o que faz, cada parâmetro, o que devolve e, quando ajuda, um exemplo. Nenhuma linha de código mudou, só comentários.
- **Arquivos alterados:** `src/lib/lumeFrases.js`, `src/components/Lume.jsx`, `src/lib/estudo.js` (função `minutosNaSemana`)
- **Por que mudou:** deixar o código fácil de ler e de manter. O VS Code mostra essa documentação quando você passa o mouse sobre o nome de uma função.
- **Como testar:** abra `src/lib/lumeFrases.js` no VS Code e passe o mouse sobre `escolherFrase` ou `frasesDoMomento` em qualquer arquivo que as use.
- **Cuidados:** nenhum, o comportamento é o mesmo.
- **Conferido:** comparei o antes e o depois e só linhas de comentário mudaram. Lint sem avisos novos, build ok, os 25 testes das frases passaram de novo e os exemplos escritos nos comentários foram rodados e dão o resultado anunciado.

## 2026-12-20 — Lume mais vivo (commit 87432a8)

- **O que mudou:**
  - O Lume agora fala frases escolhidas pelo momento: madrugada, prazo mais próximo, minutos estudados hoje, meta da semana e tarefas pendentes. 70% das vezes ele usa uma frase do momento (se houver alguma) e no resto uma frase geral. Nunca repete a última frase. Tarefas atrasadas ficam de fora de propósito, para ele não cobrar.
  - Ele reage ao que você faz: ao concluir uma tarefa ou ao salvar um tempo de estudo, dá um pulinho, fica com os olhos felizes e fala uma frase.
  - Quatro expressões: normal, sonolento (das 0h às 4h59), feliz e dormindo (3 minutos sem mexer em nada, com as asas paradas).
  - O brilho do bumbum acompanha a meta semanal. Quanto mais perto da meta, mais forte. Ao trocar a meta na barra, o brilho atualiza.
  - Os olhos seguem o mouse (só com mouse, e desligado para quem pediu menos movimento no sistema).
  - O balão de fala aparece e some com uma animação curta (0,15 s).
  - O Lume agora também aparece nas telas Tarefas e Foco (pequeno), além da Hoje.
  - As frases saíram de dentro do componente e foram para um arquivo próprio, fácil de editar.
- **Arquivos alterados:**
  - `src/lib/lumeFrases.js` (novo): listas de frases, escolha da frase, próximo prazo e os "avisos" entre telas
  - `src/components/Lume.jsx`: expressões, reações, sono, olhos e balão
  - `src/index.css`: brilho (`--b`), pulinho, modo dormindo
  - `src/lib/estudo.js`: nova função `minutosNaSemana`
  - `src/components/PainelInicio.jsx`: avisa o Lume quando a meta semanal muda
  - `src/pages/Hoje.jsx`: passa os dados do dia para o Lume e avisa quando conclui tarefa
  - `src/pages/Tarefas.jsx`: Lume pequeno no topo e aviso ao concluir tarefa (botão, arrastar ou modal)
  - `src/pages/Foco.jsx`: Lume pequeno no topo e aviso ao concluir tarefa
- **Por que mudou:** o Lume só falava frases sorteadas ao ser clicado e só existia na tela Hoje. Agora ele percebe o que você faz e ajuda a dar vontade de estudar.
- **Como testar:**
  1. Em Hoje, clique no Lume várias vezes: as frases mudam e nunca repetem em seguida.
  2. Em Tarefas, conclua uma tarefa: o Lume dá um pulinho e fala.
  3. Mexa o mouse em volta dele: os olhos seguem.
  4. Troque a "Meta" na tela Hoje: o brilho do bumbum muda.
  5. Fique 3 minutos sem mexer em nada: ele dorme. Qualquer movimento acorda.
- **Cuidados:**
  - Ele só reage nas telas em que está visível (Hoje, Tarefas e Foco).
  - Os avisos entre telas usam eventos do navegador: `lumen:tarefa-concluida` (novo), `lumen:sessao` (já existia) e `lumen:meta` (novo).
  - Se o carregamento dos dados do estudo falhar, o Lume pode sugerir "5 minutinhos" mesmo que você já tenha estudado.
- **Conferido:** lint sem avisos novos e build ok; 25 testes das frases passaram (cenários de madrugada, prazos, meta, dados ainda carregando, título muito longo e frase repetida); as 5 aparências do Lume foram desenhadas numa imagem para conferir o formato. **Não foi testado no navegador:** animações, pulinho, olhos seguindo o mouse e o sono.

## 2026-12-20 — Animações mais rápidas e leves (commit 998663e)

- **O que mudou:**
  - A entrada em cascata ao trocar de página ficou mais curta: de 0,4 s para 0,26 s, e o atraso do último bloco foi de 0,18 s para 0,09 s.
  - Cartões das tarefas ganharam um "pop" de 0,18 s ao chegar numa coluna, e a borda muda de forma suave ao passar o mouse.
- **Arquivos alterados:** `src/index.css`, `src/pages/Tarefas.jsx`
- **Por que mudou:** deixar a experiência sem espera e mais confortável, só com movimento e transparência (que não pesam).
- **Como testar:** troque de página e arraste um cartão entre as colunas de Tarefas.
- **Cuidados:** quem desliga as animações no sistema continua sem animações (regra `prefers-reduced-motion` já existia).
- **Conferido:** lint e build ok. Não testado no navegador.

## 2026-12-20 — Tarefas feitas não aparecem mais como "atrasada" (commit 4a9a98f)

- **O que mudou:** no cartão da coluna Feito, o prazo agora aparece como data (por exemplo "1 de fev."), e não como "atrasada 7 dias".
- **Arquivos alterados:** `src/pages/Tarefas.jsx` (componente `Cartao`)
- **Por que mudou:** a função `textoPrazo` diz "atrasada" sempre que a data já passou, mesmo que a tarefa já esteja concluída.
- **Como testar:** abra Tarefas e olhe os cartões da coluna Feito.
- **Cuidados:** só mexe no cartão da tela Tarefas. As outras telas que usam `textoPrazo` (Hoje e Notificações) já escondem as tarefas feitas, então não precisaram mudar.
- **Conferido:** lint e build ok. Não testado no navegador.
