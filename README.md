# Decillion Personal (etapa 1)
React + TypeScript + Vite + Tailwind + Supabase. Requer Node 20+.

## 1. Supabase
1. Crie um projeto em supabase.com.
2. SQL Editor: cole e execute `supabase/migrations/001_base.sql`.
3. Authentication: DESATIVE o cadastro público ("Allow new users to sign up"). Isso é obrigatório para a segurança.
4. Authentication > Users > Add user (com "Auto Confirm"): crie o professor e depois rode no SQL Editor:
   `update profiles set role = 'personal' where email = 'professor@exemplo.com';`
5. Alunos: primeiro o professor cadastra no app; depois você cria o usuário com o mesmo e-mail.

## 2. No VS Code
Copie `.env.example` para `.env.local`, preencha com a URL e a chave anon (Project Settings > API) e rode:

    npm install
    npm run dev

## 3. Vercel
Envie a pasta para um repositório no GitHub (o `.env.local` fica de fora), importe na Vercel (preset Vite)
e cadastre as duas variáveis em Settings > Environment Variables antes do deploy.

## Teste de segurança antes de usar
Com dois professores, confirme que um não vê os alunos nem os exercícios do outro.

## Pendente
Montagem e atribuição de treinos, execução, histórico, evolução, dashboard, upload de vídeo,
login por CPF, convite automático, "esqueci minha senha" e testes automatizados.
