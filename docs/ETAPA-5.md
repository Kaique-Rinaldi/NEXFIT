# Etapa 5: financeiro do professor e planos comerciais

## Aplicar (primeiro no nexfit-dev)
1. SQL Editor: rode `supabase/migrations/012_financeiro.sql` (desfazer: `down/012_financeiro_down.sql`). Precisa da migration 009 já aplicada.
2. Extraia o zip no projeto, teste com `npm run dev` e depois `git push`.

## O que entra
- **Aba Financeiro** (professor): Resumo, Planos e Despesas.
  - Resumo: recebido no mês, previsto até o fim do mês, despesas, resultado, planos vencidos, receita média por aluno, gráfico de 6 meses (recebido contra despesas), receita por plano e por aluno.
  - Planos do professor: nome, descrição, valor e duração (1, 3, 6 ou 12 meses); ativar e desativar.
  - Despesas: descrição, categoria, valor, data e observações; excluir com confirmação.
- **Registrar pagamento** no perfil do aluno: escolher um plano cadastrado preenche nome, valor e vencimento sozinho. Também registra a forma de pagamento (Pix, dinheiro, cartão, transferência ou outro).
- **Planos comerciais do NEXFIT:** Start (5 alunos, R$ 29,90), Pro (50 alunos, R$ 59,90) e Business (150 alunos, R$ 99,90) já aparecem no painel admin, onde você pode editar valores e limites.

## Como os números são calculados
Recebido e despesas: soma dos registros reais. Previsto: recebido do mês mais o valor da última cobrança dos alunos cujo plano vence até o fim do mês. Planos vencidos: alunos cujo último plano já terminou, com o valor da última cobrança. As duas últimas são estimativas, e a tela avisa isso.

## Roteiro de teste
- [ ] Cadastrar o plano "Trimestral" (R$ 270, 3 meses).
- [ ] Registrar pagamento de um aluno escolhendo esse plano: o valor e o vencimento (3 meses depois) devem preencher sozinhos.
- [ ] Conferir o "Recebido no mês" no Resumo.
- [ ] Registrar uma despesa e ver o resultado do mês mudar; excluir a despesa.
- [ ] Desativar o plano e conferir que ele some da lista do pagamento.
- [ ] No painel admin, ver os planos Start, Pro e Business.

## Ainda não está
Pagamento parcial e desconto, valores a receber por aluno com data de cobrança, editar plano ou despesa (por ora desativa ou exclui), exportação em Excel e PDF, lembretes de cobrança e a trava de recursos por plano (Start, Pro e Business já têm limite de alunos, mas os recursos ainda não são liberados por plano).
