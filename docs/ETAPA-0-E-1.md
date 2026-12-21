# Etapa 0 e Etapa 1: como aplicar

## ETAPA 0: proteção (faça antes de tudo)

**1. Checkpoint no Git** (terminal do VS Code, na pasta do projeto)
```
git add .
git commit -m "Checkpoint antes da etapa 1"
git tag v0.1-piloto
git push origin main --tags
git checkout -b evolucao/etapa-1
```
A `main` fica intacta e a tag `v0.1-piloto` é o ponto de retorno. Para voltar: `git checkout main`.
Depois de aplicar os arquivos deste zip: `git add .`, `git commit -m "Etapa 1"`, `git push -u origin evolucao/etapa-1`. A Vercel cria um endereço de teste para essa branch.

**2. Projeto de testes no Supabase**
1. supabase.com, New project, nome `nexfit-dev` (o plano gratuito permite 2 projetos ativos).
2. No SQL Editor do projeto novo, rode na ordem: 001, 002, 003, 004, 005, 006, 007 e 008.
3. Authentication, Sign In / Providers: desligue "Allow new users to sign up".
4. Na Vercel, Settings, Environment Variables: deixe as variáveis atuais marcadas só em **Production** e crie as mesmas duas (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`) com os valores do `nexfit-dev` marcadas só em **Preview**. Assim a branch de teste nunca encosta nos dados reais.

**3. Regra das migrations:** cada alteração nova tem um arquivo em `supabase/migrations/` e o arquivo para desfazer em `supabase/migrations/down/`. Rode sempre primeiro no `nexfit-dev`. No banco real, só depois de validar. Antes de migrar o banco real, exporte um backup (o plano gratuito não faz backup automático).

## ETAPA 1: aplicar

1. **Banco:** rode `supabase/migrations/008_etapa1.sql` (primeiro no nexfit-dev).
2. **Funções do servidor** (precisam do Supabase CLI; use `npx`, sem instalar nada):
```
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase functions deploy invite-student
npx supabase functions deploy cpf-login --no-verify-jwt
```
O project ref é o código do endereço do projeto (`https://CODIGO.supabase.co`). A chave de administrador já fica guardada no servidor do Supabase: ela **nunca** vai para o site.
3. **Authentication, URL Configuration:** em Site URL, coloque o endereço da Vercel. Em Redirect URLs, adicione o endereço da Vercel, `http://localhost:5173` e o endereço de preview.
4. **E-mails:** o envio padrão do Supabase é limitado e pensado só para testes. Para clientes reais, configure SMTP próprio em Authentication, SMTP Settings.
5. **CPF do professor:** para o professor entrar por CPF, rode: `update profiles set cpf = '00000000000' where email = 'seu@email.com';` (11 números, sem pontos).

## Roteiro de teste (marque cada item)
- [ ] Cadastrar aluno novo, abrir o perfil e clicar em "Enviar convite por e-mail".
- [ ] Abrir o e-mail, clicar no link, criar a senha e cair no painel do aluno.
- [ ] Sair e entrar com o **CPF** e a senha do aluno.
- [ ] Sair e testar "Esqueci minha senha"; criar outra senha pelo link.
- [ ] Editar nome, telefone e CPF de um aluno.
- [ ] Arquivar o aluno: sumir da lista, aparecer em "Arquivados" e o aluno perder os treinos no app.
- [ ] Reativar o aluno: o acesso volta.
- [ ] Rodar `supabase/tests/isolamento.sql` com dois professores: tudo deve dar 0.
- [ ] Conferir que o professor B não vê os alunos do professor A.

## Ainda não está nesta etapa
- Editar itens de um treino já enviado (precisa do versionamento de fichas).
- Limite de tentativas no login por CPF (entra na Etapa 3).
- Cadastro de professor pelo próprio site (por enquanto você cria no Supabase).
