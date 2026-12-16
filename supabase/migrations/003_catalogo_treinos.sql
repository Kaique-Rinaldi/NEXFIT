create table catalog_exercises (
  id uuid primary key default gen_random_uuid(),
  name text not null unique, modality text not null check (modality in ('Musculação','Futebol')),
  category text not null, equipment text not null, difficulty text not null, instructions text not null,
  video_url text not null default '' check (video_url = '' or video_url like 'https://%')
);
alter table catalog_exercises enable row level security;
create policy read_catalog on catalog_exercises for select to authenticated using (true);
revoke insert, update, delete on catalog_exercises from anon, authenticated;

create table training_plans (
  id uuid primary key default gen_random_uuid(), personal_id uuid not null references profiles,
  name text not null, modality text not null check (modality in ('Musculação','Futebol')),
  created_at timestamptz not null default now()
);
-- cada item é uma cópia do exercício: editar a biblioteca não altera treinos já prescritos
create table training_plan_items (
  id uuid primary key default gen_random_uuid(), plan_id uuid not null references training_plans on delete cascade,
  position int not null, name text not null, category text not null default '', instructions text not null default '',
  video_url text not null default '', sets int check (sets > 0), reps int check (reps > 0), load_kg numeric,
  rest_s int, duration_min int, notes text not null default ''
);
create table training_assignments (
  id uuid primary key default gen_random_uuid(), plan_id uuid not null references training_plans on delete cascade,
  student_id uuid not null references students, assigned_at timestamptz not null default now(), unique (plan_id, student_id)
);
create index on training_plans (personal_id); create index on training_plan_items (plan_id); create index on training_assignments (student_id);

create function student_has_access(sid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from student_subscriptions where student_id = sid
   and starts_on <= (now() at time zone 'America/Sao_Paulo')::date and ends_on >= (now() at time zone 'America/Sao_Paulo')::date) $$;
create function plan_visible_to_student(pid uuid) returns boolean language sql stable security definer set search_path = public as
$$ select exists (select 1 from training_assignments a join students s on s.id = a.student_id
   where a.plan_id = pid and s.user_id = auth.uid() and student_has_access(s.id)) $$;

alter table training_plans enable row level security;
alter table training_plan_items enable row level security;
alter table training_assignments enable row level security;
create policy p_own on training_plans for all using (personal_id = auth.uid()) with check (personal_id = auth.uid() and is_personal());
create policy p_student on training_plans for select using (plan_visible_to_student(id));
create policy i_own on training_plan_items for all
  using (exists (select 1 from training_plans p where p.id = plan_id and p.personal_id = auth.uid()))
  with check (exists (select 1 from training_plans p where p.id = plan_id and p.personal_id = auth.uid()));
create policy i_student on training_plan_items for select using (plan_visible_to_student(plan_id));
create policy a_own on training_assignments for all
  using (exists (select 1 from training_plans p where p.id = plan_id and p.personal_id = auth.uid()))
  with check (exists (select 1 from training_plans p where p.id = plan_id and p.personal_id = auth.uid())
              and exists (select 1 from students s where s.id = student_id and s.personal_id = auth.uid()));
create policy a_student on training_assignments for select
  using (exists (select 1 from students s where s.id = student_id and s.user_id = auth.uid()));

insert into catalog_exercises (name, modality, category, equipment, difficulty, instructions) values
('Supino reto com barra','Musculação','Peito','Barra e banco','Intermediário','Deite com os pés firmes no chão, desça a barra até o meio do peito e empurre sem tirar o quadril do banco.'),
('Supino inclinado com halteres','Musculação','Peito','Halteres e banco inclinado','Intermediário','Com o banco a 30 graus, empurre os halteres para cima e desça devagar até alinhar com o peito.'),
('Crucifixo com halteres','Musculação','Peito','Halteres e banco','Iniciante','Abra os braços com cotovelos levemente flexionados até sentir o peito alongar e feche juntando os halteres.'),
('Flexão de braços','Musculação','Peito','Peso do corpo','Iniciante','Corpo alinhado da cabeça aos pés, desça o peito perto do chão e empurre de volta.'),
('Crossover na polia','Musculação','Peito','Polia dupla','Intermediário','Puxe os cabos à frente do corpo em arco, apertando o peito no final.'),
('Puxada frontal','Musculação','Costas','Polia alta','Iniciante','Puxe a barra até o alto do peito com o tronco firme, sem balançar.'),
('Remada curvada com barra','Musculação','Costas','Barra','Intermediário','Tronco inclinado e coluna neutra, puxe a barra em direção ao abdômen.'),
('Remada baixa na polia','Musculação','Costas','Polia baixa','Iniciante','Sentado, puxe o triângulo até o abdômen juntando as escápulas.'),
('Barra fixa','Musculação','Costas','Barra fixa','Avançado','Pendure-se e puxe o corpo até o queixo passar da barra, descendo com controle.'),
('Levantamento terra','Musculação','Costas e pernas','Barra e anilhas','Avançado','Com a barra rente às pernas e coluna neutra, estenda quadril e joelhos juntos para levantar.'),
('Agachamento livre','Musculação','Pernas','Barra e suporte','Intermediário','Pés na largura dos ombros, desça com a coluna neutra e joelhos alinhados aos pés.'),
('Leg press 45','Musculação','Pernas','Leg press','Iniciante','Empurre a plataforma sem travar os joelhos e desça até cerca de 90 graus.'),
('Cadeira extensora','Musculação','Pernas','Cadeira extensora','Iniciante','Estenda os joelhos até quase travar e desça devagar.'),
('Mesa flexora','Musculação','Pernas','Mesa flexora','Iniciante','Deitado, flexione os joelhos levando os calcanhares aos glúteos e retorne com controle.'),
('Afundo com halteres','Musculação','Pernas','Halteres','Intermediário','Dê um passo à frente e desça até o joelho de trás quase tocar o chão, mantendo o tronco ereto.'),
('Stiff com barra','Musculação','Posterior e glúteos','Barra','Intermediário','Com joelhos levemente flexionados, leve o quadril para trás descendo a barra rente às pernas.'),
('Elevação pélvica','Musculação','Glúteos','Barra e banco','Intermediário','Costas apoiadas no banco, suba o quadril até alinhar com o tronco e aperte os glúteos.'),
('Panturrilha em pé','Musculação','Panturrilha','Máquina ou degrau','Iniciante','Suba na ponta dos pés o máximo que puder e desça alongando.'),
('Desenvolvimento com halteres','Musculação','Ombros','Halteres e banco','Intermediário','Empurre os halteres acima da cabeça sem arquear a lombar e desça até a altura das orelhas.'),
('Elevação lateral','Musculação','Ombros','Halteres','Iniciante','Eleve os braços pelos lados até a altura dos ombros, sem balançar o tronco.'),
('Elevação frontal','Musculação','Ombros','Halteres','Iniciante','Eleve os halteres à frente até a altura dos ombros e desça devagar.'),
('Remada alta','Musculação','Ombros','Barra','Intermediário','Puxe a barra rente ao corpo até o peito, com os cotovelos acima das mãos.'),
('Face pull','Musculação','Ombros e costas','Polia com corda','Iniciante','Puxe a corda em direção ao rosto abrindo os cotovelos.'),
('Rosca direta com barra','Musculação','Bíceps','Barra','Iniciante','Cotovelos junto ao corpo, flexione os braços e desça sem balançar.'),
('Rosca alternada com halteres','Musculação','Bíceps','Halteres','Iniciante','Flexione um braço de cada vez, girando a palma para cima durante a subida.'),
('Rosca martelo','Musculação','Bíceps','Halteres','Iniciante','Com as palmas voltadas uma para a outra, flexione os cotovelos.'),
('Tríceps na polia com corda','Musculação','Tríceps','Polia alta e corda','Iniciante','Cotovelos fixos ao lado do corpo, estenda os braços abrindo a corda no final.'),
('Tríceps testa','Musculação','Tríceps','Barra W e banco','Intermediário','Deitado, flexione os cotovelos levando a barra perto da testa e estenda.'),
('Mergulho no banco','Musculação','Tríceps','Banco','Iniciante','Mãos apoiadas no banco, desça o corpo flexionando os cotovelos e empurre de volta.'),
('Prancha','Musculação','Abdômen','Peso do corpo','Iniciante','Apoie antebraços e pontas dos pés, corpo reto, e mantenha o abdômen contraído.'),
('Abdominal crunch','Musculação','Abdômen','Colchonete','Iniciante','Deitado, eleve os ombros do chão contraindo o abdômen, sem puxar o pescoço.'),
('Elevação de pernas','Musculação','Abdômen','Colchonete','Intermediário','Deitado, eleve as pernas estendidas até 90 graus e desça sem encostar no chão.'),
('Passe curto em duplas','Futebol','Passe','Bola e cones','Iniciante','Troquem passes rasteiros com a parte interna do pé, a 5 metros de distância.'),
('Passe longo','Futebol','Passe','Bola','Intermediário','Apoie o pé ao lado da bola e acerte com o peito do pé, acompanhando o movimento da perna.'),
('Domínio orientado','Futebol','Domínio','Bola','Intermediário','Receba a bola e amorteça já direcionando o toque para o lado que vai seguir.'),
('Domínio de peito','Futebol','Domínio','Bola','Intermediário','Abra o peito, recue o corpo no contato e deixe a bola cair no pé.'),
('Condução em slalom','Futebol','Condução','Bola e 8 cones','Iniciante','Conduza a bola entre os cones com toques curtos e cabeça erguida.'),
('Condução com mudança de direção','Futebol','Condução','Bola e cones','Intermediário','Conduza em velocidade e mude de direção com a parte externa do pé.'),
('Finalização de primeira','Futebol','Finalização','Bolas e gol','Avançado','Receba o passe lateral e finalize sem dominar, buscando o canto do gol.'),
('Chute de fora da área','Futebol','Finalização','Bolas e gol','Intermediário','Corpo sobre a bola, pé de apoio ao lado e contato firme com o peito do pé.'),
('Escada de agilidade','Futebol','Agilidade','Escada de agilidade','Iniciante','Passe pelos quadrados com apoios rápidos e curtos, olhando à frente.'),
('Circuito com cones','Futebol','Agilidade','Cones','Intermediário','Percorra o circuito alternando arrancadas, deslocamentos laterais e giros.'),
('Coordenação com bola','Futebol','Coordenação','Bola','Iniciante','Faça toques alternados com os dois pés mantendo a bola no ar.'),
('Tiro de 20 metros','Futebol','Condicionamento físico','Cones','Intermediário','Corra a 20 metros na máxima velocidade e retorne caminhando para recuperar.'),
('Rondo 4x1','Futebol','Posicionamento','Bola e cones','Intermediário','Quatro jogadores trocam passes em um quadrado enquanto um tenta roubar a bola.'),
('Cabeceio','Futebol','Finalização','Bola','Intermediário','Olhos abertos, contraia o pescoço e acerte a bola com a testa.');
