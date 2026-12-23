# Ajustes do Financeiro + Agenda

## Aplicar (primeiro no nexfit-dev)
1. SQL Editor: rode `supabase/migrations/013_agenda.sql` (desfazer: `down/013_agenda_down.sql`).
2. Extraia o zip, teste com `npm run dev` e depois `git push`.

## O que mudou
- **Gráfico do Financeiro:** agora é compacto (6 colunas com o valor recebido de cada mês). Antes aparecia esticado na vertical.
- **Despesas:** a aba saiu do Financeiro, e o Resumo mostra só receita (recebido, previsto, pagantes, vencidos). A tabela de despesas continua no banco, sem uso, e nada foi apagado.
- **Planos:** agora é possível editar, ativar, desativar e excluir. Plano que já foi usado em pagamentos não pode ser excluído, só desativado.
- **Agenda** (nova aba): semana com navegação, novo atendimento (aluno, data, hora, duração de 30 a 90 min), repetição semanal por 4, 8 ou 12 semanas, concluir, faltou, reagendar e cancelar. Concluir ou marcar falta já registra a presença do aluno. O banco recusa dois atendimentos no mesmo horário.
- **Menu:** como ficaram muitas abas, Exercícios e Financeiro passaram para a aba **Mais**.
- **App do aluno:** o Início mostra o próximo atendimento agendado.

## Roteiro de teste
- [ ] Cadastrar um atendimento para amanhã às 08:00; tentar outro no mesmo horário: deve recusar.
- [ ] Agendar com repetição de 4 semanas e conferir as 4 datas.
- [ ] Reagendar um atendimento para outro dia e ver a semana mudar.
- [ ] Concluir um atendimento e ver a presença no perfil do aluno.
- [ ] Entrar como o aluno: ver o próximo atendimento no Início.
- [ ] Editar, desativar e excluir planos; tentar excluir um plano já usado em pagamento.

## Ainda não está na Agenda
Lista de espera, pacotes de sessões com controle de uso, cancelar a série inteira de uma vez, visão mensal e Google Calendar.
