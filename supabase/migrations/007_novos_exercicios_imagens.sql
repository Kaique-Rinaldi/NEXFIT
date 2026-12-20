insert into catalog_exercises (name, modality, category, equipment, difficulty, instructions) values
('Tríceps francês com halter','Musculação','Tríceps','Halter e banco','Intermediário','Sentado, segure um halter com as duas mãos acima da cabeça, flexione os cotovelos descendo o peso atrás da nuca e estenda de volta.'),
('Tríceps na polia com barra','Musculação','Tríceps','Polia alta e barra reta','Iniciante','Cotovelos junto ao corpo, empurre a barra para baixo até estender os braços e retorne devagar.'),
('Abdominal remador','Musculação','Abdômen','Colchonete','Iniciante','Deitado, leve o tronco e um joelho em direção um ao outro, alternando as pernas com controle.'),
('Elevação de joelhos na barra fixa','Musculação','Abdômen','Barra fixa','Intermediário','Pendurado na barra, eleve os joelhos até o peito contraindo o abdômen e desça sem balançar.'),
('Panturrilha sentada','Musculação','Panturrilha','Máquina de panturrilha sentado','Iniciante','Sentado com os joelhos apoiados, suba na ponta dos pés e desça alongando a panturrilha.'),
('Rosca concentrada','Musculação','Bíceps','Halter e banco','Iniciante','Sentado, apoie o cotovelo na parte interna da coxa e flexione o braço levando o halter ao ombro.'),
('Rosca alternada sentada','Musculação','Bíceps','Halteres e banco','Iniciante','Sentado com as costas retas, flexione um braço de cada vez girando a palma para cima.'),
('Abdominal oblíquo','Musculação','Abdômen','Colchonete','Iniciante','Deitado, eleve o tronco girando um ombro em direção ao joelho oposto, alternando os lados.'),
('Abdominal infra','Musculação','Abdômen','Colchonete','Intermediário','Deitado, com o tronco apoiado, eleve as pernas estendidas contraindo a parte baixa do abdômen e desça com controle.')
on conflict (name) do nothing;
update catalog_exercises set equipment = 'Halter (ou barra W) e banco' where name = 'Tríceps testa';
