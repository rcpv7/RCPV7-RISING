RCPV 7 RISING
Plataforma oficial da comunidade e dos campeonatos RCPV7.

VISÃO GERAL
- Interface pública responsiva com navegação independente por seção.
- Área de jogador com autenticação Supabase.
- Painel administrativo com cargos owner, admin e moderator.
- Editor visual e CMS para textos, imagens e fundos das páginas.
- Cadastros administrativos para equipes, jogadores, competições, temporadas, partidas, artilharia, premiações, depoimentos, ocorrências, regulamentos e notícias.
- Publicação de resultados e atualização da classificação com base nas partidas finalizadas.
- Atualização pública em tempo real via Supabase Realtime.
- Hall da Fama com campeões, artilharia e ranking histórico de treinadores.

TECNOLOGIA
- Front-end: HTML, CSS e JavaScript.
- Autenticação, banco de dados, armazenamento e atualização em tempo real: Supabase.
- Publicação estática: GitHub Pages.

CONFIGURAÇÃO DO SUPABASE
Execute os arquivos no SQL Editor do projeto Supabase, nesta ordem:
1. supabase/admin_setup.sql
2. supabase/site_cms_setup.sql
3. supabase/site_records_setup.sql

O terceiro arquivo atualiza os tipos de registros aceitos, inclui depoimentos e habilita a publicação de alterações da tabela site_records no Supabase Realtime.
Os scripts devem ser executados no projeto Supabase conectado ao site. Não publique chaves secretas no repositório; somente a chave pública/publishable pode estar no front-end.

PERMISSÕES
- Owner: controle total e gerenciamento de administradores.
- Admin: gestão do conteúdo e dos registros do campeonato.
- Moderator: gestão operacional conforme as políticas RLS configuradas.
- Visitantes: leitura pública dos conteúdos publicados.
A autorização é validada no Supabase por meio da função current_admin_role() e das políticas Row Level Security.

FLUXO DE OPERAÇÃO
1. Cadastre as equipes e seus responsáveis.
2. Cadastre competições e temporadas.
3. Registre as partidas com campeonato, rodada/fase, data, equipes e status.
4. Ao marcar uma partida como finalizada e informar os dois placares, a tabela é recalculada automaticamente.
5. Cadastre artilharia, premiações, depoimentos, notícias, regulamentos e ocorrências para publicação nas respectivas áreas.
6. Confira os dados como visitante e valide as permissões com contas de cada cargo.

OBSERVAÇÕES
- A classificação atual é calculada com base nos resultados finalizados registrados em site_records.
- A tabela exibida é uma classificação geral das partidas registradas; competições diferentes devem ser mantidas com identificadores/nome consistentes nos cadastros.
- O funcionamento real depende de os scripts SQL terem sido executados no projeto Supabase correto e de as permissões Realtime estarem ativas.
- O conteúdo de demonstração deve ser substituído por dados oficiais antes de divulgar números ou estatísticas como definitivos.
