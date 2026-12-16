insert into catalog_exercises (name, modality, category, equipment, difficulty, instructions) values
('Voador (peck deck)','Musculação','Peito','Máquina voador','Iniciante','Sentado com as costas apoiadas, segure as manoplas na altura do peito, junte os braços à frente contraindo o peito e retorne devagar sem soltar o peso.')
on conflict (name) do nothing;
