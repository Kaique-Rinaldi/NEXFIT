# Etapa 2: painel administrativo da Decillion

## Aplicar (primeiro no nexfit-dev)
1. SQL Editor: rode `supabase/migrations/009_admin.sql`. Os professores que já existem entram no plano "Piloto" (1000 alunos, ativo) para nada deixar de funcionar.
2. Crie a conta do administrador em Authentication, Users (e-mail e senha, "Auto Confirm User") e cadastre-a como admin:
```
insert into platform_admins (user_id) select id from profiles where email = 'admin@suaempresa.com';
```
Use um e-mail **diferente** do professor. O admin entra pela mesma tela de login e cai no painel, separado do app dos professores.
3. Extraia o zip dentro do projeto e rode `npm run dev`.

## O que o painel faz
Indicadores (profissionais, alunos, contas ativas e suspensas, testes, assinaturas ativas, receita recorrente, cadastros em 30 dias), lista de profissionais com suspender e reativar conta, assinatura por profissional (plano, status, fim do teste e do período), planos comerciais com limite de alunos e preço, e registro das ações. O admin vê somente contagens: não enxerga alunos, treinos nem dados de saúde.

## Regras no banco
- Conta suspensa, teste vencido ou assinatura vencida/cancelada: o profissional perde o acesso aos dados e os alunos dele perdem o acesso ao app. Nada é apagado.
- Cadastrar aluno acima do limite do plano é recusado. Sem assinatura cadastrada, o limite é 10.
- Só quem está em `platform_admins` executa as funções admin_*.

## Roteiro de teste
- [ ] Entrar como admin e ver os números.
- [ ] Criar um segundo professor (Supabase, `update profiles set role='personal'...`) e conferir que ele aparece na lista.
- [ ] Criar o plano "Teste" com limite 2 e atribuir ao professor 2. Cadastrar 3 alunos: o terceiro deve ser recusado.
- [ ] Suspender o professor 2: ele vê "Conta indisponível" e o aluno dele não vê treinos. Reativar: tudo volta.
- [ ] Entrar como professor comum e rodar no SQL com o token dele (ou pelo app) `select * from admin_coaches()`: deve dar "Acesso negado".
- [ ] Conferir o registro de ações.

## Ainda não existe
Cobrança automática dos professores (as assinaturas são controladas por você, à mão), cadastro de professor pelo site e envio de e-mail de boas-vindas.
