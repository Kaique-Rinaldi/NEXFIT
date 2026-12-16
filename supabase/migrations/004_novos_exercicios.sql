insert into catalog_exercises (name, modality, category, equipment, difficulty, instructions) values
('Supino reto com halteres','Musculação','Peito','Halteres e banco','Intermediário','Deite com um halter em cada mão, empurre acima do peito e desça devagar até os cotovelos passarem levemente da linha do banco.'),
('Supino inclinado com barra','Musculação','Peito','Barra e banco inclinado','Intermediário','Com o banco a 30 graus, desça a barra até a parte alta do peito e empurre sem tirar as costas do banco.')
on conflict (name) do nothing;
