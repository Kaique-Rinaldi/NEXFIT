# Etapa 4: dashboard inteligente, presença e avaliação física

## Aplicar (primeiro no nexfit-dev)
1. SQL Editor: rode `supabase/migrations/011_gestao.sql`. Para desfazer: `down/011_gestao_down.sql`.
2. Extraia o zip no projeto, rode `npm run dev` e teste. Depois `git push`.

## O que entra
- **Dashboard:** alertas calculados com os treinos concluídos de verdade: aluno sem treinar (você escolhe 3, 5, 7, 10 ou 14 dias), queda de frequência (últimos 14 dias contra os 14 anteriores, só quando havia pelo menos 2 treinos), plano perto de vencer e plano vencido. Tocar no alerta abre o perfil do aluno. Novos indicadores: treinos da semana, alunos que treinaram nos últimos 14 dias (retenção) e inativos.
- **Presença** (perfil do aluno): registrar presença, falta ou falta justificada em qualquer data, frequência dos últimos 30 dias e aviso de faltas recorrentes (2 ou mais seguidas).
- **Avaliação física** (perfil do aluno): peso, altura, data e observações, com IMC calculado pelo banco (peso ÷ altura²), histórico, gráficos de peso e IMC e comparação entre a primeira e a última avaliação. O IMC aparece como indicador informativo.

## Roteiro de teste
- [ ] Registrar presença, falta e falta justificada em datas diferentes; refazer uma data e conferir que muda.
- [ ] Marcar 2 faltas seguidas e ver o aviso de recorrência.
- [ ] Criar 2 avaliações em datas diferentes; conferir IMC (ex.: 80 kg e 180 cm dão 24,7), gráficos e comparação.
- [ ] Tentar peso 5 ou altura 400: deve recusar.
- [ ] No Início, conferir os alertas com um aluno ativo sem treinos; tocar e abrir o perfil.
- [ ] Mudar "Avisar após X dias" e ver a lista mudar.

## Ainda não está nesta etapa
- **Pagamentos pendentes e metas não alcançadas** nos alertas (dependem do módulo financeiro e das metas, que vêm adiante).
- **Editar uma avaliação** (por ora exclui e cadastra de novo) e **PDF da avaliação** (Etapa de PDFs).
- **Modelos de treino e histórico de versões das fichas**: ficam para a próxima etapa (4B), porque mexem na estrutura dos treinos e precisam de cuidado para não afetar o histórico dos alunos.
