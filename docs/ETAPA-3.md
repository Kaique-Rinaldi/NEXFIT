# Etapa 3: app instalável, privacidade e segurança do login

## Aplicar (primeiro no nexfit-dev)
1. SQL Editor: rode `supabase/migrations/010_privacidade.sql`.
2. Publique de novo a função do CPF (agora com limite de tentativas):
```
npx supabase functions deploy cpf-login --no-verify-jwt
```
3. Extraia o zip no projeto, rode `npm run dev` para testar e `git push` para publicar.

## Antes de vender: preencha e revise os textos
Os termos e a política estão em `src/pages/Legal.tsx` como **modelo inicial**. Troque tudo o que está entre [colchetes] (razão social, CNPJ, e-mails, encarregado de dados) e **peça a revisão de um advogado**, principalmente sobre quem é controlador e operador dos dados dos alunos. Se mudar o texto, altere também `TERMS_VERSION`: todos os usuários terão de aceitar de novo.

## O que muda
- **App instalável:** Android mostra o cartão "Instalar" no app do aluno; no iPhone aparece a instrução de Compartilhar, Adicionar à Tela de Início. Ícones e manifesto já estão prontos (troque os de `public/icons` pelos da sua marca quando tiver).
- **Aceite obrigatório:** no primeiro acesso depois desta versão, professor e aluno aceitam termos e privacidade. O aceite fica registrado com versão e data. Os documentos também ficam em `/#termos` e `/#privacidade`.
- **Aba Conta do aluno:** exportar os próprios dados (arquivo) e solicitar a exclusão.
- **Painel admin:** nova seção com os pedidos de exclusão. "Anonimizar e concluir" apaga nome, e-mail, telefone, CPF, peso e anotações do aluno; as contagens de treino ficam sem identificação. Depois remova o usuário em Authentication, Users.
- **Login por CPF:** 5 erros por CPF ou 30 por IP bloqueiam por 15 minutos.

## Roteiro de teste
- [ ] Entrar com um usuário e ver a tela de aceite. Aceitar e entrar. Sair e entrar de novo: não pede mais.
- [ ] Abrir `/#termos` e `/#privacidade` sem estar logado.
- [ ] Android (Chrome), no endereço publicado: instalar e abrir pelo ícone. iPhone (Safari): Adicionar à Tela de Início.
- [ ] Aba Conta: exportar os dados e conferir o arquivo.
- [ ] Aluno de teste: solicitar exclusão. Como admin, aparecer na lista e concluir. Conferir que o aluno ficou "Aluno removido".
- [ ] Errar a senha 5 vezes no login por CPF: na sexta vez, aparece "Muitas tentativas".

## Limites desta etapa
O app **abre rápido e é instalável, mas ainda não funciona sem internet**: ver treinos e registrar séries offline é a Etapa 7. A exclusão da conta no Supabase Auth ainda é um passo manual.
