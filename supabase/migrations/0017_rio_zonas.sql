-- Robô de Prospecção — Rio de Janeiro: Zona Sul e Zona Oeste (Barra e Jacarepaguá) por bairros.
-- Supabase → SQL Editor → New query → colar TUDO → Run. Pode rodar de novo sem problema.
-- Não apaga nada. Depois, em Configurações, clique em "Validar locais" (grátis).

update regions set ordem = 0 where nome = '011 Capital';
update regions set ordem = 1 where nome = '011 ABC';
update regions set ordem = 2 where nome = '011 Grande SP';
update regions set ordem = 3 where nome = '012 São José dos Campos';
update regions set ordem = 4 where nome = '013 Baixada Santista';
update regions set ordem = 5 where nome = '014 Bauru e Marília';
update regions set ordem = 6 where nome = '015 Sorocaba e região';
update regions set ordem = 7 where nome = '019 Campinas e região';
update regions set ordem = 8 where nome = '016 Ribeirão Preto e região';
update regions set ordem = 9 where nome = '017 São José do Rio Preto e região';
update regions set ordem = 10 where nome = '018 Presidente Prudente e Araçatuba';
update regions set ordem = 11 where nome = '041 Curitiba e região';
update regions set ordem = 12 where nome = '048 Florianópolis e região';
update regions set ordem = 13 where nome = '047 Joinville e Blumenau';
update regions set ordem = 14 where nome = '047 Balneário Camboriú e região';
update regions set ordem = 15 where nome = '061 Distrito Federal';
update regions set ordem = 16 where nome = '062 Goiânia e região';
update regions set ordem = 17 where nome = '065 Cuiabá e região';
update regions set ordem = 18 where nome = '068 Rio Branco e região';
update regions set ordem = 19 where nome = '082 Maceió e região';
update regions set ordem = 20 where nome = '096 Macapá e região';
update regions set ordem = 21 where nome = '092 Manaus e região';
update regions set ordem = 22 where nome = '071 Salvador e região';
update regions set ordem = 23 where nome = '085 Fortaleza e região';
update regions set ordem = 24 where nome = '027 Vitória e região';
update regions set ordem = 25 where nome = '098 São Luís e região';
update regions set ordem = 26 where nome = '067 Campo Grande e região';
update regions set ordem = 27 where nome = '031 Belo Horizonte e região';
update regions set ordem = 28 where nome = '091 Belém e região';
update regions set ordem = 29 where nome = '083 João Pessoa e região';
update regions set ordem = 30 where nome = '081 Recife e região';
update regions set ordem = 31 where nome = '086 Teresina e região';
update regions set ordem = 32 where nome = '021 Rio de Janeiro e região';
update regions set ordem = 33 where nome = '084 Natal e região';
update regions set ordem = 34 where nome = '051 Porto Alegre e região';
update regions set ordem = 35 where nome = '069 Porto Velho e região';
update regions set ordem = 36 where nome = '095 Boa Vista e região';
update regions set ordem = 37 where nome = '079 Aracaju e região';
update regions set ordem = 38 where nome = '063 Palmas e região';

insert into regions (nome, uf, ddd, descricao, ordem) values ('021 Rio Zona Sul', 'RJ', '21', 'Rio de Janeiro capital: bairros da Zona Sul', 39)
  on conflict (nome) do update set uf = excluded.uf, ddd = excluded.ddd, descricao = excluded.descricao, ordem = excluded.ordem;
insert into locations (region_id, nome_exibicao, serpapi_canonical, tipo, camada, ddd_esperado, validado_em)
select r.id, v.* from regions r, (values
  ('Copacabana', 'Copacabana,State of Rio de Janeiro,Brazil', 'Neighborhood', 'minima', '21', null::timestamptz),
  ('Botafogo', 'Botafogo,State of Rio de Janeiro,Brazil', 'Neighborhood', 'minima', '21', null::timestamptz),
  ('Ipanema', 'Ipanema,State of Rio de Janeiro,Brazil', 'Neighborhood', 'minima', '21', null::timestamptz),
  ('Flamengo', 'Flamengo,State of Rio de Janeiro,Brazil', 'Neighborhood', 'minima', '21', null::timestamptz),
  ('Leblon', 'Leblon,State of Rio de Janeiro,Brazil', 'Neighborhood', 'media', '21', null::timestamptz),
  ('Laranjeiras', 'Laranjeiras,State of Rio de Janeiro,Brazil', 'Neighborhood', 'media', '21', null::timestamptz),
  ('Gávea', 'Gavea,State of Rio de Janeiro,Brazil', 'Neighborhood', 'media', '21', null::timestamptz),
  ('Lagoa', 'Lagoa,State of Rio de Janeiro,Brazil', 'Neighborhood', 'media', '21', null::timestamptz),
  ('Jardim Botânico', 'Jardim Botanico,State of Rio de Janeiro,Brazil', 'Neighborhood', 'media', '21', null::timestamptz),
  ('Catete', 'Catete,State of Rio de Janeiro,Brazil', 'Neighborhood', 'media', '21', null::timestamptz),
  ('Humaitá', 'Humaita,State of Rio de Janeiro,Brazil', 'Neighborhood', 'media', '21', null::timestamptz),
  ('Cosme Velho', 'Cosme Velho,State of Rio de Janeiro,Brazil', 'Neighborhood', 'ampla', '21', null::timestamptz),
  ('Glória', 'Gloria,State of Rio de Janeiro,Brazil', 'Neighborhood', 'ampla', '21', null::timestamptz),
  ('Leme', 'Leme,State of Rio de Janeiro,Brazil', 'Neighborhood', 'ampla', '21', null::timestamptz),
  ('Rocinha', 'Rocinha,State of Rio de Janeiro,Brazil', 'Neighborhood', 'ampla', '21', null::timestamptz),
  ('São Conrado', 'Sao Conrado,State of Rio de Janeiro,Brazil', 'Neighborhood', 'ampla', '21', null::timestamptz),
  ('Urca', 'Urca,State of Rio de Janeiro,Brazil', 'Neighborhood', 'ampla', '21', null::timestamptz),
  ('Vidigal', 'Vidigal,State of Rio de Janeiro,Brazil', 'Neighborhood', 'ampla', '21', null::timestamptz)
) as v(nome_exibicao, serpapi_canonical, tipo, camada, ddd_esperado, validado_em)
where r.nome = '021 Rio Zona Sul'
on conflict (region_id, serpapi_canonical) do nothing;


insert into regions (nome, uf, ddd, descricao, ordem) values ('021 Rio Zona Oeste (Barra e Jacarepaguá)', 'RJ', '21', 'Rio de Janeiro capital: Barra, Recreio e Jacarepaguá', 40)
  on conflict (nome) do update set uf = excluded.uf, ddd = excluded.ddd, descricao = excluded.descricao, ordem = excluded.ordem;
insert into locations (region_id, nome_exibicao, serpapi_canonical, tipo, camada, ddd_esperado, validado_em)
select r.id, v.* from regions r, (values
  ('Barra da Tijuca', 'Barra da Tijuca,State of Rio de Janeiro,Brazil', 'Neighborhood', 'minima', '21', null::timestamptz),
  ('Recreio dos Bandeirantes', 'Recreio dos Bandeirantes,State of Rio de Janeiro,Brazil', 'Neighborhood', 'minima', '21', null::timestamptz),
  ('Jacarepaguá', 'Jacarepagua,State of Rio de Janeiro,Brazil', 'Neighborhood', 'minima', '21', null::timestamptz),
  ('Taquara', 'Taquara,State of Rio de Janeiro,Brazil', 'Neighborhood', 'minima', '21', null::timestamptz),
  ('Freguesia (Jacarepaguá)', 'Freguesia (Jacarepagua),State of Rio de Janeiro,Brazil', 'Neighborhood', 'media', '21', null::timestamptz),
  ('Pechincha', 'Pechincha,State of Rio de Janeiro,Brazil', 'Neighborhood', 'media', '21', null::timestamptz),
  ('Tanque', 'Tanque,State of Rio de Janeiro,Brazil', 'Neighborhood', 'media', '21', null::timestamptz),
  ('Anil', 'Anil,State of Rio de Janeiro,Brazil', 'Neighborhood', 'media', '21', null::timestamptz),
  ('Curicica', 'Curicica,State of Rio de Janeiro,Brazil', 'Neighborhood', 'media', '21', null::timestamptz),
  ('Vila Valqueire', 'Vila Valqueire,State of Rio de Janeiro,Brazil', 'Neighborhood', 'media', '21', null::timestamptz),
  ('Praça Seca', 'Praca Seca,State of Rio de Janeiro,Brazil', 'Neighborhood', 'media', '21', null::timestamptz),
  ('Barra Olímpica', 'Barra Olimpica,State of Rio de Janeiro,Brazil', 'Neighborhood', 'media', '21', null::timestamptz),
  ('Camorim', 'Camorim,State of Rio de Janeiro,Brazil', 'Neighborhood', 'ampla', '21', null::timestamptz),
  ('Cidade de Deus', 'Cidade de Deus,State of Rio de Janeiro,Brazil', 'Neighborhood', 'ampla', '21', null::timestamptz),
  ('Gardênia Azul', 'Gardenia Azul,State of Rio de Janeiro,Brazil', 'Neighborhood', 'ampla', '21', null::timestamptz),
  ('Grumari', 'Grumari,State of Rio de Janeiro,Brazil', 'Neighborhood', 'ampla', '21', null::timestamptz),
  ('Itanhangá', 'Itanhanga,State of Rio de Janeiro,Brazil', 'Neighborhood', 'ampla', '21', null::timestamptz),
  ('Joá', 'Joa,State of Rio de Janeiro,Brazil', 'Neighborhood', 'ampla', '21', null::timestamptz),
  ('Vargem Grande', 'Vargem Grande,State of Rio de Janeiro,Brazil', 'Neighborhood', 'ampla', '21', null::timestamptz),
  ('Vargem Pequena', 'Vargem Pequena,State of Rio de Janeiro,Brazil', 'Neighborhood', 'ampla', '21', null::timestamptz)
) as v(nome_exibicao, serpapi_canonical, tipo, camada, ddd_esperado, validado_em)
where r.nome = '021 Rio Zona Oeste (Barra e Jacarepaguá)'
on conflict (region_id, serpapi_canonical) do nothing;

select r.nome, count(l.id) as cidades from regions r left join locations l on l.region_id = r.id
 where r.nome in ('021 Rio Zona Sul','021 Rio Zona Oeste (Barra e Jacarepaguá)') group by r.nome order by r.nome;
