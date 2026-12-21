-- TESTE DE ISOLAMENTO ENTRE PROFESSORES. Troque PROF_A e PROF_B pelos ids reais (select id, email, role from profiles;).
-- Tudo roda dentro de uma transação e termina em ROLLBACK: nada é gravado.
begin;
insert into students (personal_id, name, email, phone, cpf) values ('PROF_A', 'Teste Isolamento', 'isolamento@teste.local', '11999999999', '99999999999');
insert into exercises (personal_id, name, modality) values ('PROF_A', 'Exercicio de teste', 'Musculação');
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"PROF_B","role":"authenticated"}', true);
select (select count(*) from students where personal_id = 'PROF_A') as alunos_de_A_vistos_por_B,        -- esperado: 0
       (select count(*) from exercises where personal_id = 'PROF_A') as exercicios_de_A_vistos_por_B,   -- esperado: 0
       (select count(*) from training_plans where personal_id = 'PROF_A') as treinos_de_A_vistos_por_B; -- esperado: 0
rollback;
-- Segundo teste (rode separado): B NÃO pode criar aluno em nome de A. O esperado é um ERRO de "row-level security".
-- begin; set local role authenticated; select set_config('request.jwt.claims','{"sub":"PROF_B","role":"authenticated"}',true);
-- insert into students (personal_id, name, email, phone, cpf) values ('PROF_A','Invasor','invasor@teste.local','11999999999','88888888888'); rollback;
