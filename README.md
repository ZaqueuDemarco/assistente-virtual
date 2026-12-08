# Assistente de Gestão (protótipo)

Assistente virtual para gestão com planilhas editáveis, painéis (dashboards) interativos e lista de tarefas, controlado por comandos em português. Interface em tema escuro.

## Como abrir

Abra o arquivo `index.html` no navegador. Não precisa instalar nada; os gráficos (Chart.js) e a exportação para Excel (SheetJS) são carregados de CDN.

## Segurança

- **Senha ou PIN** (⚙️ Configurações → Segurança): planilhas, relatório, conversa, tokens de API e chaves de IA passam a ficar **criptografados** no aparelho (AES-GCM 256, chave derivada da senha com PBKDF2-SHA256, 310 mil iterações). A senha não é guardada em lugar nenhum: sem ela, só dá para apagar tudo e restaurar um backup. O assistente **bloqueia sozinho** depois de 5, 10, 15, 30 ou 60 minutos parado (ou nunca); `bloquear` ou o botão 🔒 Bloquear trancam na hora.
- **Backup com senha**: ao fazer backup, escolha **Baixar com senha** (arquivo criptografado; a senha é pedida ao restaurar) ou **Baixar sem senha**.
- **Cópia na nuvem do Claude** (só no link do Claude): pode ser desligada em Configurações → Segurança (a cópia é apagada). Com senha ligada, a cópia na nuvem também fica criptografada.
- **Aviso antes da IA**: na primeira pergunta para cada IA, o assistente avisa o que é enviado e para quem. "Agora não" responde pelas regras, sem IA.
- **Privacidade na importação**: cada coluna pode ser **mantida**, **mascarada** (o mesmo nome vira sempre o mesmo apelido, como "Solicitante 7K2Q", sem guardar a lista de nomes reais) ou **tirada**. Colunas como telefone, e-mail, CPF, prontuário e paciente já vêm marcadas para tirar; solicitante e nome, para mascarar. A escolha vale também nas atualizações pela API.
- **Proteções da página**: o site e a versão offline trazem as bibliotecas dentro do arquivo (nada de código vindo de outro site) e uma regra de segurança (CSP) que bloqueia scripts externos, plugins, envio de formulários e páginas embutidas. O link do Claude também usa as bibliotecas embutidas.

## Onde ficam os dados

- O assistente começa **vazio**; os dados de exemplo só aparecem se você pedir (`ver dados de exemplo`).
- As planilhas ficam salvas no navegador **e**, quando aberto pelo link do Claude, numa cópia na nuvem do próprio assistente (o banco do artifact, que só o dono lê e grava). Ao abrir em qualquer aparelho (iPad, computador), ele carrega a versão mais recente. Isso resolve o iPad apagar os dados da página.
- Tokens de API não vão para a nuvem; ficam só no aparelho.
- **Minhas planilhas**: abas no topo do painel e da planilha para trocar com um toque; **Nova** importa outra.
- **Fazer backup** continua disponível para guardar um arquivo. A barra lateral mostra quando foi o último backup, e o assistente lembra no chat quando passa de 7 dias (no máximo um aviso por dia).

## Versão reserva (sem Claude e sem internet)

`assistente-offline.html` é o mesmo assistente num arquivo só, com as bibliotecas (gráficos, Excel e PDF) dentro dele. Abre com dois cliques no navegador do computador, sem internet e sem o Claude.

- Para baixar pelo assistente: `baixar versão reserva`.
- Para levar os dados: `fazer backup` no link do Claude e **Restaurar** na versão reserva.
- Fora do Claude ficam de fora só os pedidos livres (IA) e a cópia na nuvem. A conexão com API funciona (fora do Claude a página pode acessar o sistema direto).
- Depois de mudar o `index.html`, gere de novo com `node tools/build-offline.js` (usa as bibliotecas da pasta `vendor/`).

## Demonstração para portfólio

A pasta `docs/` tem a versão pública, com dados fictícios:

- `docs/index.html`: página de apresentação (fonte em `site/landing.html`).
- `docs/app.html`: o assistente abrindo com 4 áreas de exemplo (Vendas, Manutenção, Estoque, Financeiro). Não usa a nuvem; o que o visitante muda fica só no navegador dele. `reiniciar demonstração` volta ao início.
- `docs/img/`: telas usadas na apresentação.

Para gerar de novo depois de mudar o `index.html` ou a página: `node tools/build-demo.js`. Os dados são inventados pelo script, sempre os mesmos (semente fixa).

Para publicar no GitHub Pages: Settings → Pages → "Deploy from a branch", escolha o branch e a pasta `/docs`. Em repositório privado, o Pages exige plano pago do GitHub.

## Modo apresentação

Botão **Apresentar** no painel e no relatório (ou o comando `apresentar`): tela cheia, um slide por vez. No painel: capa, cartões e cada gráfico. No relatório: capa, resumo dos indicadores, um slide por indicador (resultado grande, status, tendência, gráfico e observações), treinamentos e custos.

- Setas do teclado, clique ou deslizar o dedo para navegar; **Esc** para sair.
- **Tema claro** para projetor (fica guardado), **Tela cheia** e **Salvar PDF** (um slide por página, A4 deitada).

## Relatório de análise crítica

Área **Relatório** (ou o comando `relatório`): relatório mensal de análise crítica de indicadores de manutenção de equipamentos, com identificação, indicadores e metas em três grupos, análise de cada indicador (meta, resultado, tendência, status e texto), treinamentos, custos, tecnovigilância, implantações e projetos e histórico de versões.

- Os números são digitados; resultado, status e tendência são calculados na hora.
- **Gerar texto** escreve a análise a partir dos números e das anotações, sem IA. Com IA ligada, **Melhorar com IA** reescreve usando só os dados informados.
- Sai em **Word (.docx)** com gráficos, ou em PDF pela impressão.
- **Preencher automaticamente:** escolha o mês e o ano; o assistente identifica na planilha de O.S. importada as colunas (tipo, abertura, data prevista, atendimento, fechamento, situação, equipamento, interno/externo), calcula os indicadores do mês e do mês anterior e anota as pendências (O.S. não realizadas, fora do prazo, equipamentos parados). Colunas e regras podem ser corrigidas na própria tela.
- **Começar próximo mês** guarda os resultados e já preenche o resultado anterior.
- Não aparece na demonstração do portfólio. O exemplo usa números inventados.

## Kit de teste

`exemplos/kit-de-teste/` (ou `exemplos/kit-de-teste.zip`) tem arquivos fictícios para testar o assistente: ordens de serviço, estoque de peças, plano de preventivas, contratos (CSV), orçamento x realizado (duas abas), consumo de energia (CSV), chamados (JSON), uma exportação "bagunçada" um relatório em PDF e ordens de serviço de equipamentos para o relatório de análise crítica (`10-os-engenharia-clinica.xlsx`). O arquivo `00-COMO-TESTAR.txt` lista pedidos para cada um. Para gerar de novo: `node tools/build-kit-teste.js`.

## O que já funciona

- **Importar e organizar dados**: cole dados (do Excel, Google Sheets, CSV, e-mail) ou arraste um arquivo `.xlsx`, `.xls`, `.csv`, `.txt` ou `.pdf`. O assistente:
  - em **PDF**, remonta a tabela pela posição do texto: agrupa as linhas, acha as colunas pelo cabeçalho, junta células e cabeçalhos quebrados em duas linhas e ignora linhas de traços. Funciona com PDF gerado pelo sistema (com tabela desenhada ou em texto corrido); PDF digitalizado (imagem) não tem texto e é recusado com aviso. Excel/CSV continuam sendo os formatos mais confiáveis;
  - encontra o cabeçalho mesmo quando o relatório tem título, filtros e data de emissão antes da tabela (como as exportações de sistemas de gestão e ERPs);
  - ignora linhas de total, rodapé ("Página 1 de 3"), cabeçalhos repetidos a cada página e títulos de grupo;
  - reconhece se há cabeçalho e, se não houver, dá nomes às colunas pelo conteúdo;
  - trata códigos (Nº OS, TAG, patrimônio, série) como texto, mesmo quando só têm números;
  - lê datas com hora (`01/07/2026 08:15`) e durações (`03:25`, `2h30`), que viram horas com média no painel;
  - identifica o tipo de cada coluna: data, moeda, número, percentual, categoria, e-mail, telefone ou texto;
  - padroniza datas (dd/mm/aaaa), converte valores como `R$ 1.200,50` em número, formata telefones, unifica categorias escritas de jeitos diferentes (`sao paulo`, `SÃO PAULO` → `São Paulo`) e corrige maiúsculas em nomes;
  - remove linhas duplicadas e linhas/colunas vazias, ordena por data e cria a coluna `Mês`;
  - mostra uma prévia em que você pode ajustar nomes e tipos antes de confirmar;
  - cria a planilha e monta os gráficos do painel automaticamente.

- **Assistente por comandos**: campo de comando com autocompletar (`Tab`), histórico (`↑`) e atalhos `/` ou `Ctrl+K`.
- **Planilhas**: células editáveis, renomear colunas, adicionar linhas e colunas, fórmulas (`=C2-D2`, `=SOMA(C2:C10)`, `=MEDIA()`, `=MAX()`, `=MIN()`, `=CONT()`), totais automáticos e exportação para `.csv` e `.xlsx`.
- **Painel**: indicadores com variação e minigráficos, filtros por categoria e gráficos de barras, linhas ou rosca que se atualizam quando a planilha muda.
- **Tarefas**: prazos, atrasadas em destaque e contagem de pendentes.

## Atenção hoje

No alto do painel, quando a planilha é de ordens de serviço, o assistente mostra o que precisa de ação, sem você perguntar:

- **O.S. atrasadas**: data programada já passou e a O.S. não foi fechada;
- **Vencem em 7 dias**: data programada de hoje até a próxima semana;
- **Corretivas abertas há mais de 48 h** (o prazo do relatório);
- **Equipamentos com reincidência**: 2 ou mais corretivas no mesmo equipamento nos últimos 30 dias.

Tocar num número mostra a lista no chat, com link para baixar em Excel. Respeita os filtros do painel (ex.: só a UTI).

## Velocímetros e mapa de calor

- **Indicadores do mês** (no alto do painel): os indicadores do Relatório (cumprimento de preventiva, calibração, segurança elétrica, rondas, corretiva no prazo, indisponibilidade, reincidência) em **velocímetros**, com a meta, as faixas verde/amarela/vermelha e a comparação com o mês anterior. São calculados pela planilha inteira, sem os filtros. **×** esconde; pelo chat: `mostrar velocímetros` / `esconder velocímetros`. Saem também na impressão e num slide da apresentação.
- **Cartão em velocímetro**: no lápis do cartão, em **Mostrar como**, escolha **Velocímetro**. Com uma meta, as faixas de cor seguem a meta.
- **Mapa de calor**: tabela com uma categoria nas linhas (ex.: Setor) e os meses nas colunas; quanto mais forte a cor, maior o número. Ao importar uma lista de O.S. com setor e data ele já é criado. Para outros: botão **Calor** no gráfico, **Mapa de calor** no montador, ou pelo chat: `mapa de calor de O.S. por setor`, `mapa de calor de O.S. corretivas por equipamento`.
- Visual: gráficos de período ocupam a largura toda, as linhas têm preenchimento em degradê, os botões de cada gráfico aparecem ao passar o mouse e cada cartão tem uma faixa de cor no topo (verde/amarela/vermelha quando tem meta).

## Tema claro ou escuro

O app inteiro (painel, gráficos, chat, relatório, janelas) tem **tema claro** e **escuro**. Para trocar: botão **☀️/🌙** no alto do chat ou na barra lateral, ou **⚙️ Configurações › Aparência** (Escuro, Claro ou **Igual ao aparelho**, que acompanha o modo escuro do iPad/computador). Pelo chat: `tema claro`, `tema escuro`, `tema do aparelho`. A escolha fica guardada neste aparelho; a apresentação abre no mesmo tema (e continua com o seu próprio botão).

## Resumo da semana

Na primeira vez que você abre o painel na semana, aparece no topo um **📅 Resumo da semana**: O.S. abertas e fechadas nos últimos 7 dias (com a variação sobre a semana anterior), abertas agora, atrasadas, o setor com mais aberturas e o equipamento que mais pediu conserto. **Ver resumo** mostra os detalhes no chat; **×** esconde até a semana seguinte. Se a planilha for antiga, ele usa a última semana que tem O.S. Pelo chat: `resumo da semana` ou `como foi a semana`.

## Ficha do equipamento

`ficha EQ-1051`, `ficha monitor` ou **🔎 Ficha do equipamento** (em Atenção hoje) mostra o histórico de um equipamento: total de O.S., corretivas, preventivas, abertas agora, tempo parado, tempo médio para consertar, tempo médio entre falhas, custo (se a planilha tiver), setor e as últimas O.S., com **Ver todas** e **Excel**. Se vários equipamentos combinam com o texto, ele pergunta qual. Na lista de reincidência há atalhos para a ficha de cada equipamento.

## Conferência dos dados

Na importação, antes de criar a planilha, o assistente confere e avisa: número de O.S. repetido, data de abertura vazia, data no futuro ou antes de 2000, fechamento antes da abertura, O.S. fechada sem data de fechamento, O.S. aberta com data de fechamento, valor negativo e, ao atualizar uma planilha, se vieram bem menos linhas que antes. Para O.S. repetidas há a opção **Manter só a última linha de cada O.S.**. Os dados entram como estão; é só um aviso. Pelo chat, a qualquer momento: `conferir planilha` (com **Ver** e **Excel** para cada ponto).

## Imprimir o painel

**🖨️ Imprimir** (no topo do painel) monta uma folha A4 com fundo branco: Atenção hoje, os cartões (com variação e meta) e os gráficos, respeitando os filtros. Na janela de impressão escolha **Salvar como PDF**; no iPad, Compartilhar › Imprimir. Pelo chat: `imprimir painel`.

## Visões salvas

Escolha os filtros e toque em **☆ Salvar visão** (ex.: "Corretivas da UTI"). As visões ficam na barra de filtros e abrem com um toque; × apaga. Pelo chat: `salvar visão Corretivas da UTI`, `abrir visão corretivas da uti`, `visões`. Vão no backup.

## Filtros

Sem IA disponível (modo offline, versão offline ou IA desligada), o painel e a planilha mostram uma barra de filtros que funciona sem chat. Com IA ligada a barra fica escondida e os filtros são pedidos no chat; se houver filtro ativo, aparece só a linha "Filtrado: … · Limpar filtros".

- **Período**: atalhos (Tudo, Último mês, Últimos 3 meses, Ano) ou mês inicial e final. Cartões e gráficos passam a mostrar esses meses, e a comparação com o mês anterior continua funcionando;
- **uma lista por coluna** (Situação, Tipo, Setor, Equipamento...) com **várias escolhas** (ex.: UTI Adulto e CME). Cada valor mostra quantas linhas sobram considerando os outros filtros; listas longas têm busca. **Mais filtros** mostra as demais colunas;
- **Contém o texto**: filtra enquanto você digita (equipamento, nº da O.S., tag, nome);
- os filtros ativos aparecem como etiquetas com **×** para tirar um de cada vez, e **Limpar tudo** volta a mostrar tudo;
- no celular, a barra fica recolhida no botão **Filtros** (com o número de filtros ativos).

O mesmo pelo chat: `filtrar setor UTI`, `filtrar UTI e CME`, `filtrar corretivas do CTI em outubro`, `filtrar de agosto a outubro`, `procurar bomba de infusão`, `limpar filtros`. As perguntas feitas no chat respeitam os filtros do painel e dizem isso em "Considerei".

## Perguntas sem IA

Sem nenhuma IA ligada (e sem internet), o assistente responde as perguntas mais comuns sobre a planilha aberta, usando os nomes das colunas e os valores que aparecem nela:

- contagem: "quantas corretivas o setor UTI teve em outubro?" (mostra também o mês anterior e a variação), "quantas O.S. não fechadas?", "quantas sem fechamento?";
- soma e média: "quanto gastamos com mão de obra em setembro?", "qual a média de horas das corretivas?", "qual o maior custo peças?";
- ranking: "qual setor gastou mais?", "qual equipamento teve mais corretivas?", "quem tem mais O.S. abertas?", "top 3 setores com mais O.S.";
- por grupo: "quantas corretivas por setor em outubro?", "quantas O.S. por mês?";
- listas: "quais peças estão abaixo do estoque mínimo?", "em quais meses o realizado passou do orçado?", "quais contratos vencem nos próximos 6 meses?", "quais O.S. estão atrasadas?" (data programada antes de hoje e ainda não fechada), "quais O.S. com custo peças acima de 1000?".

Cada resposta diz o que foi considerado ("Considerei: Tipo = Corretiva · mês Out/26") e traz botões para ver as linhas, criar o gráfico ou o cartão no painel. O menu de pedidos e as sugestões do chat trazem perguntas prontas feitas com os dados da planilha. Com uma IA ligada, as perguntas vão primeiro para a IA; as regras continuam como reserva.

### Evolução dos indicadores

Em **Relatório**, a seção **Evolução dos indicadores** mostra os últimos 12 meses de cada indicador, calculados direto da planilha de O.S. (mesmas regras do preenchimento automático), com a linha da meta e os meses dentro ou fora dela. Os gráficos de cada indicador no relatório, no Word e na apresentação também passam a mostrar esses meses. Pelo chat: `evolução dos indicadores` (últimos 6 meses numa tabela).

### Mais coisas sem IA

- **Continuar a pergunta**: depois de uma resposta, "e em setembro?", "e na UTI?", "e as preventivas?", "e por setor?", "e o custo?" reaproveitam a pergunta anterior (por 30 minutos).
- **Comparar meses**: "compare setembro com outubro" (total e tabela por tipo de serviço, com variação), "compare as corretivas de setembro e outubro por setor".
- **Evolução**: "evolução das corretivas" mostra mês a mês e a tendência do último mês contra a média dos três anteriores.
- **Indicadores da engenharia clínica**: "indicadores de outubro", "SLA das corretivas em outubro", "taxa de preventivas" — os mesmos cálculos do relatório, com meta, mês anterior e status; para um ou dois indicadores, lista o que ficou pendente ou fora do prazo. O botão **Preencher o relatório** leva os números para o relatório.
- **Tempo médio entre datas**: "tempo médio de reparo por setor" (abertura → fechamento), "tempo médio de atendimento em outubro" (abertura → atendimento), com mediana, maior e os mais demorados.
- **Relatório pelo chat**: "preencher relatório de outubro".
- **Das respostas**: botões **Baixar em Excel** (as linhas da resposta) e **Filtrar o painel** (aplica os mesmos filtros na barra).
- **Vários pedidos**: "gráfico de O.S. por setor e depois filtrar outubro" faz um de cada vez.

### Dicionário de palavras

O assistente já vem sabendo outros nomes usados na engenharia clínica: conserto, reparo, defeito, quebra = corretiva; revisão = preventiva; aferição = calibração; CTI = UTI; PS, pronto-socorro = emergência; central de material = CME; concluída, finalizada = fechada; esperando peça = aguardando peça; terceirizado = externo; respirador = ventilador pulmonar; ECG = eletrocardiógrafo...

Para não confundir, uma palavra só é trocada quando a planilha **não** a usa e **tem** o significado (se a planilha tiver a coluna "Falha", "falha" continua sendo a coluna). A resposta mostra a troca em "Considerei". Digite `dicionário` (ou use o menu) para ver a lista, desligar palavras prontas e acrescentar as suas. Quando uma palavra continua desconhecida, o assistente avisa em vez de chutar e oferece abrir o dicionário. As suas palavras ficam neste aparelho e vão no backup.

## Pedidos livres

No link do Claude, o assistente entende pedidos em linguagem natural. Os comandos conhecidos continuam funcionando na hora; perguntas (com "?", "qual", "quantas", "me diga", "poderia"...) e tudo o que as regras não reconhecem vão para o Claude, que:

- consulta os dados de verdade antes de responder (nunca inventa números): "quantas O.S. corretivas o CTI teve em agosto?", "qual equipamento deu mais custo?";
- monta gráficos e cartões com filtro e meses próprios: "faça um gráfico das corretivas por setor de julho a agosto";
- filtra o painel e executa comandos do assistente (exportar, criar tarefa, ordenar...);
- lembra das últimas perguntas, então dá para continuar: "e em setembro?".

Comandos que apagam ou restauram dados nunca são executados pela IA; ela diz qual comando digitar. O primeiro pedido livre pede sua permissão e usa o seu limite de uso do Claude. Fora do Claude, sem chave de IA, valem os comandos e as perguntas sem IA (acima).

Gráficos comparativos e com filtro (funcionam também sem a IA):

- `gráfico de O.S. abertas x fechadas` → barras comparando os valores Aberta e Fechada da coluna Situação;
- `O.S. abertas x fechadas por mês` → uma série para cada valor, mês a mês;
- `gráfico de O.S. corretivas por setor em agosto` → filtro por valor e por mês;
- `gráfico de custo por setor de julho a agosto` → intervalo de meses.

O assistente reconhece valores das colunas (aberta, fechada, corretiva, Produção...) pelo radical, sem ligar para plural ou gênero. Quando um pedido de gráfico ou cartão tem palavras que ele não conhece, ou várias partes ("um gráfico por setor e outro por mês"), ele passa o pedido para a IA.

## Conectar à API do seu sistema

Em **Importar dados → Conectar a uma API** (ou o comando `conectar api`), informe:

- **Endereço (URL)** da API, por exemplo `https://seusistema.com.br/api/ordens-servico`. Se os resultados vêm em páginas, coloque `{pagina}` no endereço (`...?page={pagina}`) e o assistente busca todas (até 50).
- **Cabeçalhos** com o token ou a chave, um por linha: `Authorization: Bearer SEU_TOKEN`.
- **Onde está a lista** (opcional): o assistente acha sozinho a lista de registros dentro do JSON (ex.: `dados.itens`). Campos aninhados viram colunas (`Equipamento › setor`), datas ISO viram dd/mm/aaaa e respostas em CSV também são aceitas.
- **Atualizar sozinho**: a cada 15 min, 1 h ou 4 h enquanto a página estiver aberta.

Depois, o botão **Atualizar** no painel (ou `atualizar`) traz os dados novos e mantém os tipos de coluna, cartões e gráficos. `editar conexão` muda endereço/token, `desconectar api` para de buscar. O token fica só no navegador e não vai no arquivo de backup.

Requisitos: o sistema precisa permitir acesso pelo navegador (CORS) e usar `https://`. Dentro do Claude a página não acessa sistemas externos; para usar a API, abra o `index.html` no navegador do computador.


### API de teste

Para experimentar sem um sistema real: em **Conectar a uma API**, toque em **Usar a API de teste (dados fictícios)** e depois em **Conectar e buscar dados**. São 90 ordens de serviço inventadas, em 3 páginas JSON (`api-teste/ordens-{pagina}.json`), com campos aninhados como numa API de verdade. Os arquivos são gerados por `node tools/build-api-teste.js` e publicados junto com o assistente, por isso funcionam também dentro do Claude.

## Apagar dados

- Botão **Apagar dados** no painel e na planilha: apagar a planilha atual, esvaziar as linhas (mantendo as colunas), apagar só os exemplos ou apagar tudo.
- Ícone de lixeira ao lado de cada planilha na barra lateral.
- Comandos: `apagar dados`, `apagar exemplos`, `apagar planilha Nome`, `apagar tudo`.
- `desfazer` recupera a última exclusão. `ver dados de exemplo` traz os exemplos de volta sem apagar suas planilhas.

## Gráficos do seu jeito

Peça com suas palavras no assistente, usando os nomes das colunas da sua planilha:

- `quantidade de O.S. por setor` — conta registros por grupo
- `O.S. por mês` — evolução no tempo (agrupa qualquer coluna de data por mês; também `por ano`, `por dia`)
- `top 10 equipamentos` — ranking dos maiores
- `tempo médio por técnico` — média por grupo
- `custo por tipo de manutenção` — soma em R$, só quando você pede
- `pizza por situação`, `... em ranking`, `... em barras`
- `limpar gráficos`, `esconder custo` / `mostrar custo`

Ou clique em **Novo gráfico** para escolher o que medir, como agrupar, o tipo (barras, ranking, linhas, rosca) e quantos mostrar. O lápis em cada gráfico abre a edição. Ao importar, os gráficos automáticos contam registros; custo só aparece se você pedir.

## Cartões do painel

Os cartões do topo são simples: título, valor e a variação em relação ao período anterior (▲/▼ vs mês anterior).

- **Lápis** em cada cartão abre o editor. Todos os campos são **texto livre**, com sugestões enquanto digita, e embaixo de cada um aparece o que o assistente entendeu:
  - *O que mostrar*: "quantidade de O.S.", "custo total", "tempo médio", "maior custo";
  - *Considerar só*: "abertas", "corretivas da Produção", "abertas e em andamento" (valores da mesma coluna = um OU outro; de colunas diferentes = todos juntos);
  - *Período*: deixe **vazio** (ou "nenhum") para não usar período nem comparação; ou escreva "todo o período", "último mês", "agosto", "julho a setembro", "01/08 a 15/09", "desde 01/09", "até 31/07", "últimos 30 dias", "últimos 3 meses", "esta semana", "este ano", "2026";
  - *Comparar com*: "período anterior", "julho", "não comparar";
  - *Meta* (opcional): "95%", "até 48 h", "no mínimo 30", "até R$ 50.000". O cartão ganha uma faixa **verde** (na meta), **amarela** (até 10% longe) ou **vermelha** (fora da meta). Sem "até"/"no mínimo", custo, tempo, abertas e atrasadas contam como "quanto menor, melhor"; o resto, "quanto maior, melhor" (**Inverter** troca);
  - *Título* (opcional) e posição.
- Se algo não for reconhecido, o aviso diz o que existe nos dados (colunas de número, meses disponíveis).
- **×** remove o cartão (dá para `desfazer`); **+ Novo cartão** cria um.
- Por texto: `cartão de O.S. abertas`, `cartão de custo do último mês`, `cartões de julho a setembro`, `cartões de todo o período`, `remover cartão de O.S. abertas`, `restaurar cartões`.
- Os cartões respeitam o filtro escolhido no painel.

## Custo ou número?

Uma coluna só é tratada como dinheiro (R$) quando os valores têm "R$" ou o nome indica claramente dinheiro (custo, preço, valor, receita, despesa...). Quantidades, horas, contagens e códigos (O.S., TAG, patrimônio) nunca viram dinheiro nem entram em somas. Cada gráfico diz a unidade ("soma em R$", "soma (número, não é dinheiro)", "quantidade de registros").

Também ficam fora das somas as colunas que só parecem número: códigos de equipamento (mesmo repetidos), datas que o Excel grava como número (`46290,6`) e datas no formato `20260925`, que são convertidas para dd/mm/aaaa. Se um cartão mostrar um valor absurdo (centenas de milhões ou bilhões), ele exibe o botão **Marcar como código**. O comando `verificar` mostra como cada coluna está sendo calculada.

Para corrigir: troque o tipo no cabeçalho da coluna, na tela da planilha, ou diga `total não é custo` / `valor é custo`.

## Exemplos de comandos

| Comando | O que faz |
|---|---|
| `ajuda` | Lista os comandos |
| `importar dados` | Abre a importação (ou simplesmente cole os dados na página) |
| `organizar` | Identifica e arruma a planilha atual |
| `resumo` | Totais e médias da planilha atual |
| `nova planilha Clientes com colunas Nome, Cidade, Valor` | Cria uma planilha |
| `abrir planilha Estoque` | Troca de planilha |
| `adicionar linha Out; Serviços; 52000; 29000` | Insere uma linha |
| `adicionar coluna Meta` | Insere uma coluna |
| `somar receita` · `média de custo` · `maior lucro` | Cálculos rápidos |
| `ordenar por receita desc` | Ordena as linhas |
| `filtrar categoria = Serviços` · `limpar filtro` | Filtra o painel |
| `criar gráfico de receita e custo por mês` | Adiciona gráfico ao painel |
| `gráfico de pizza de lucro por categoria` | Gráfico de rosca |
| `nova tarefa Ligar para fornecedor até 30/09` | Cria tarefa com prazo |
| `concluir tarefa 2` | Conclui uma tarefa |
| `exportar excel` · `exportar csv` | Baixa a planilha |
| `apagar exemplos` | Remove planilhas e tarefas de exemplo |
| `apagar planilha Nome` · `apagar tudo` | Exclui uma planilha ou tudo |
| `desfazer` | Recupera a última exclusão |
| `backup` · `restaurar backup` | Salva / carrega um arquivo com todos os dados |
| `armazenamento` | Mostra quanto espaço os dados ocupam |
| `ver dados de exemplo` | Adiciona os exemplos de volta |

Os dados iniciais (Vendas 2026 e Estoque) são fictícios, só para demonstração.

## Próximos passos possíveis

- Conectar a um modelo de linguagem para entender pedidos livres, além dos comandos.
- Sincronizar os dados entre dispositivos (hoje isso é feito com o arquivo de backup).
