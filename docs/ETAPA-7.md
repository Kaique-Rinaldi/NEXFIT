# Assinaturas e trava por plano

## Aplicar (primeiro no nexfit-dev)
1. SQL Editor: rode `supabase/migrations/014_assinaturas.sql` (desfazer: `down/014_assinaturas_down.sql`). Precisa das migrations 009, 011, 012 e 013 já aplicadas.
2. Extraia o zip, teste com `npm run dev` e depois `git push`.

## Como funciona
- Cada plano comercial tem **recursos liberados**, marcados no painel admin (em Planos comerciais, Editar): gestão financeira, avaliações físicas, controle de presença, alertas inteligentes e métodos de treino com modelos. Start, Pro e Business começam como: **Start** sem recursos extras, **Pro** e **Business** com todos. Altere à vontade.
- A trava vale **no banco**, não só na tela: com o recurso bloqueado, o professor vê um cartão "🔒" no lugar e o banco recusa a gravação.
- O plano **Piloto** (professores que já existiam) tem tudo liberado.
- Professor sem nenhum plano atribuído fica só com o básico (alunos, treinos simples, biblioteca) e limite de 10 alunos.
- **Minha assinatura** (aba Início, professor): plano, situação (teste ou ativa e até quando), alunos usados contra o limite, recursos incluídos, **pedido de mudança de plano** (upgrade ou downgrade) e **cupom**.
- **Admin:** aprova ou recusa pedidos de mudança (aprovar só troca o plano; status e vencimento seguem sob seu controle, porque a cobrança é manual), cria cupons de dias extras de teste e define os dias de teste de cada plano.
- Em downgrade, o professor **não perde nem tem dados apagados**: o que já foi gravado continua; ele só não consegue criar novos itens do recurso bloqueado.

## Roteiro de teste
- [ ] Admin: editar o plano Start, conferir que nenhum recurso está marcado, e atribuir esse plano a um professor de teste.
- [ ] Como esse professor: Financeiro, Alertas, Presença, Avaliação, Modelos e métodos aparecem com 🔒; o campo de método some do montador.
- [ ] Cadastrar 6 alunos no plano Start (limite 5): o sexto deve ser recusado.
- [ ] Professor: Início, Minha assinatura, Detalhes, Solicitar o plano Pro. Admin: aprovar. Professor: recarregar a página e ver os recursos liberados.
- [ ] Admin: criar o cupom TESTE10 (10 dias). Professor em período de teste: aplicar o cupom e ver o prazo aumentar. Aplicar de novo: deve recusar.
- [ ] Professor com plano Pro: nada bloqueado.

## Limites
Cobrança e renovação automática (cartão ou Pix) dependem de um gateway de pagamento e não estão incluídas. Cupom de desconto em dinheiro, cancelamento pelo próprio professor e histórico de assinaturas ainda não existem.
