# Treinos avançados: métodos, modelos e versões

## Aplicar (primeiro no nexfit-dev)
1. Se você chegou a rodar a antiga migration da agenda, rode antes: `drop table appointments;`. Apague do projeto os arquivos `src/pages/Agenda.tsx`, `supabase/migrations/013_agenda.sql` e `supabase/migrations/down/013_agenda_down.sql`.
2. SQL Editor: rode `supabase/migrations/013_treinos_avancados.sql` (desfazer: `down/013_treinos_avancados_down.sql`).
3. Extraia o zip, teste com `npm run dev` e depois `git push`. A agenda saiu do app e o menu voltou a ter 5 abas.

## O que entra
- **Editar treinos já enviados:** nome, exercícios, séries, repetições, cargas, descanso, observações e ordem. Cada salvamento guarda a versão anterior (consulte em "Versões anteriores") e os alunos veem a ficha nova. Tudo roda numa única transação no banco.
- **Métodos de verdade:** drop-set (quantos drops e % de redução), rest-pause (mini-séries), pirâmide crescente e decrescente (reps e carga que variam série a série) e **bi-set, tri-set e circuito** (marque "Fazer em sequência com o exercício anterior"). O aluno vê uma linha para cada série, drop ou mini-série, com a carga e as repetições prescritas, e registra cada uma.
- **Modelos:** "Novo modelo", "Salvar como modelo" a partir de um treino, "Duplicar", "Editar", "Excluir" e "Usar modelo" (abre pronto para ajustar e enviar a um ou mais alunos, sem mexer no modelo original).

## Roteiro de teste
- [ ] Montar um treino com drop-set (3 séries, 2 drops, 20%) e enviar a um aluno. No app dele, conferir as 5 linhas e as cargas dos drops.
- [ ] Montar um bi-set (marcar "em sequência" no 2º exercício) e conferir a etiqueta Bi-set A1 e A2 no app do aluno.
- [ ] Pirâmide crescente: 4 séries, 12 reps e 20 kg no início, 6 reps e 40 kg no final. Conferir as 4 linhas.
- [ ] Editar um treino que o aluno já usou: trocar uma carga e salvar. Conferir a versão anterior listada e que o histórico do aluno continua igual.
- [ ] Salvar como modelo, usar o modelo para outro aluno e conferir que o original não mudou.

## Limites
Os métodos EMOM, AMRAP, cluster, isometria, repetições parciais, tempo sob tensão, periodização, ciclos e a agenda de publicação ficaram de fora. Restaurar uma versão antiga ainda é manual (a versão é só para consulta). Se um aluno estiver com um treino em andamento no momento da edição, as séries dele podem se desalinhar.
