# Transição do Portal GAIA para 2027

## Auditoria e critérios

O clone foi aberto em GaiaRobotca/portal-gaia, partindo de `a120048`. O fork pessoal não participa da entrega. Este trabalho não migra a base. As telas geram projeções a partir dos registros existentes, sem copiar nem recadastrar horas.

- `members.hours` é saldo acumulado e sem data. Presenças, ajustes e aprovações o incrementam. O relatório anual soma apenas deltas datados de `hoursLog`. O saldo acumulado continua separado.
- `attendance.js` registra a presença e seus créditos na mesma transação, identificados por presença e integrante. A projeção conta a sessão e o crédito em indicadores distintos. IDs duplicados e vínculos inconsistentes aparecem na auditoria. Créditos antigos identificados apenas pelo texto não recebem vínculo por aproximação.
- Sessões sem crédito vinculado aparecem no histórico de presença, com pendência. Não viram crédito anual inferido. Créditos órfãos continuam no relatório quando datados, com indicação de divergência. Fontes sem data e diferenças entre o saldo e a soma histórica ficam na planilha, sem alterar a origem.
- A lista de presenças contém somente presentes. O portal não armazena a convocação completa nem categoriza historicamente as atividades, portanto faltas, frequência, reuniões e capacitações individualizadas não são inferidas. Tarefas com entrega aprovada contam IDs de tarefa únicos, com data de revisão.
- O fechamento registra metadados em `annualCycles[ano]` por transação administrativa no fluxo normal do portal. Bloqueia novas presenças e exclusões ordinárias do período. Ajustes posteriores requerem motivo, data efetiva, confirmação e trilha no histórico. A projeção é viva. O fechamento não é uma fotografia imutável nem uma regra de autorização do Firebase.
- `hoursGoal` é um parâmetro legado sem ano e permanece preservado. Uma meta anual entra somente em `annualCycles[ano].goal`. A versão oficial possui referências a horas para certificado, sem módulo autônomo de emissão ou regras de elegibilidade confirmadas. A meta não autoriza emitir um certificado.

## Calendário do ICTE

Os 44 registros exibidos vêm do [Anexo I da sede Uberaba](https://sistemas.uftm.edu.br/integrado/?secret=uftm&to=magic%3A2bf02fb3e3aa9ce05dc5ce95) na [publicação 16913 do SISCAD](https://sistemas.uftm.edu.br/integrado/sistemas/pub/publicacao.html?secao=584&publicacao=16913), consultada em 25/12/2026. A publicação vincula a [Resolução COENS 585/2026](https://sei4.uftm.edu.br/sei/publicacoes/controlador_publicacoes.php?acao=publicacao_visualizar&id_documento=1984386&id_orgao_publicacao=0) e a [Resolução COENS 587/2026](https://sei4.uftm.edu.br/sei/publicacoes/controlador_publicacoes.php?acao=publicacao_visualizar&id_documento=2035950&id_orgao_publicacao=0). A fonte usada para as datas foi o Anexo I, sem misturar o calendário específico da Medicina.

- Aulas de 2027/1: 3 de março a 10 de julho. Aulas de 2027/2: 2 de agosto a 13 de dezembro.
- A primeira etapa do ICTE é em 11, 13, 14 e 15 de fevereiro e em 26, 28 e 29 de julho. As lacunas são intencionais. O calendário distingue os eventos de veteranos, calouros e alunos especiais.
- Também foram incluídos resultados, repescagem, validação, cancelamento, trancamento, AACCS/AEXT, exames finais, recessos e feriados do Anexo I.
- Pendências: horários e instruções específicas das etapas do DRCA, matrícula de calouros e transferências por edital, férias com delimitação própria e eventos indicados apenas como previsão. Foram consultados [DRCA](https://proace.uftm.edu.br/reitoria/registro-e-controle-academico), [PROGRAD](https://comunica.uftm.edu.br/prograd) e o [índice anterior](https://antigo.uftm.edu.br/proens/ensino/calendarios-academicos). Não há data estimada publicada no portal.

O calendário oficial é versionado no código e combinado por ID com `calEvents` na leitura. Para retificar, conserve o ID e substitua datas, metadados e fonte. Os alertas aparecem no portal. Não há agendador de e-mail acadêmico e importar o calendário não dispara mensagens.

## Produção, backup e campanha

O saldo real de 2026 permanece **não verificado**. O acesso administrativo ao Firebase e a política aplicada não foram verificados. Não houve leitura direta de registros de membros nem migração. Para operar sobre a base, exportar por acesso autorizado, guardar a cópia fora do Git com controle de acesso, verificar integridade e ensaiar a restauração numa instância privada. Não usar o Firebase da equipe como massa de teste.

`GAIA-NATAL-2026` tem texto preservado fora do Git e lógica de filtragem e simulação em `christmas-campaign.js`. O helper requer reserva transacional durável por endereço e uma fila injetada. Ele não está habilitado na interface. O fluxo corrente de `notice-mail.js` reserva por ID de membro e pode repetir falhas confirmadas. Isso não satisfaz, por si só, a campanha única por endereço. Antes de ativar, é necessário comprovar o estado anterior da campanha, integrar armazenamento privado de recibos, confirmar serviço, template e cota no EmailJS, e revisar a prévia com a configuração real. O helper conserva tentativas incertas ou em andamento quando a reserva é durável.

Aviso e campanha com estado pendente. Envios iniciados por esta execução: **0**. Aceites, falhas e resultados incertos desta execução: **0**. Ativos, destinatários válidos, duplicados, inválidos e pendentes na base: **não verificados**.

## Validação

`node --test tests/*.test.cjs` usa somente dados sintéticos, testa o milissegundo da virada no fuso de São Paulo, deduplicação, encerramento, alertas, correções de calendário e simulação da campanha. O roteiro `tests/attendance.browser.cjs` usa Chromium, instância simulada, relógio controlado e ExcelJS 4.4.0 para verificar presença e planilhas sem produção.
