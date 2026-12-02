# Perfis, agenda e agendamentos: implantação e testes

Branch: `feature/melhorias-web-api`, criada de `origin/main` em `54a410f`.

## Mudanças

- Cadastro e edição do prestador consultam ViaCEP com oito dígitos, sem impedir preenchimento manual em caso de falha. O cadastro e o perfil do cliente passam a aceitar endereço opcional.
- Clientes e prestadores podem adicionar, substituir e remover fotos no perfil. O navegador otimiza JPG/PNG selecionados de até 10 MB para uma imagem de até 512 pixels por lado e até 1 MB. A API valida tipo real, tamanho e dimensões e persiste a foto no PostgreSQL. O cabeçalho e o perfil público do prestador exibem a foto.
- Agendamentos aceitam de 1 a 20 especialidades distintas do prestador e descrição opcional de até 2.000 caracteres. Cada agendamento continua ocupando uma única vaga.
- A listagem e os detalhes das solicitações mostram nome do cliente, tipo/modelo do veículo, serviços, descrição, horário e status.
- A agenda oferece edição individual de capacidade, bloqueio, data e hora. Data/hora só mudam sem agendamentos vinculados, inclusive cancelados. A capacidade não pode ficar abaixo das reservas ativas. A visualização e a configuração semanal foram reorganizadas para telas menores.
- Ações destrutivas usam vermelho; aprovação/conclusão usam verde; remarcação usa destaque amarelo. As especialidades do perfil público não exibem o antigo botão Adicionar.

## Banco e compatibilidade

A atualização automática existente (`spring.jpa.hibernate.ddl-auto=update`) cria:

- `dados_perfil_usuario`: endereço opcional e colunas `foto` (`bytea`) e `foto_tipo`, com vínculo ao usuário. A imagem fica separada de `usuario` para não carregar bytes de foto em cada consulta de conta ou agendamento.
- `agendamento_especialidade`: associação das várias especialidades do agendamento.
- `agendamento.descricao_problema`: coluna opcional.

Não há exclusão de registros nem migrations novas. O campo antigo `especialidadeId` continua aceito no cadastro do agendamento e presente na resposta. O novo web envia `especialidadeIds`. Se ambos forem enviados, a especialidade principal deve corresponder à primeira da lista. Registros anteriores sem associação nova são lidos como um agendamento com a especialidade antiga.

Os dados novos na resposta são aditivos: `especialidadeIds`, `descricaoProblema`, `clienteNome`, `veiculoTipo` e `veiculoModelo`. O mobile mantém o contrato de uma especialidade. As regras de autorização do agendamento permanecem nas consultas protegidas da API.

## Endpoints de perfil

| Método e caminho | Uso |
| --- | --- |
| `GET /api/v1/usuarios/me/endereco` | Endereço do usuário autenticado; 404 quando não cadastrado |
| `PUT /api/v1/usuarios/me/endereco` | Atualiza endereço completo, com complemento opcional |
| `DELETE /api/v1/usuarios/me/endereco` | Remove o endereço opcional |
| `GET /api/v1/usuarios/me/foto` | Foto do próprio usuário autenticado |
| `PUT /api/v1/usuarios/me/foto` | Multipart com campo `arquivo`; JPEG/PNG de até 1 MB e 2048 pixels por lado |
| `DELETE /api/v1/usuarios/me/foto` | Remove a foto do próprio usuário |
| `GET /api/v1/prestadores/{id}/foto` | Foto pública apenas de prestador com perfil e conta ativa |

Fotos de clientes não são expostas pelo endpoint público. Os uploads passam pelo proxy Next.js com o mesmo token Firebase usado nas demais operações. Não usamos Firestore, Firebase Storage ou um serviço de imagens adicional.

## Publicação

1. Mantenha o backup habitual do PostgreSQL antes da atualização. Publique a API primeiro e confirme o término da atualização do esquema.
2. Na EC2, ajuste `client_max_body_size` para `2m` em `/etc/nginx/conf.d/mobifix.conf` e na cópia instalada de `/usr/local/share/mobifix/nginx.conf.template`. O template versionado já contém esse limite; o envio do JAR não substitui o Nginx instalado.
3. Execute `sudo nginx -t` e, passando a validação, `sudo systemctl reload nginx`.
4. Publique o web com as mesmas variáveis de ambiente já configuradas na Vercel. Não há novas credenciais externas. ViaCEP é consultado por HTTPS no navegador.

Como os workflows da API e do web são independentes, para esta primeira atualização conjunta suspenda temporariamente o workflow web antes do merge na `main`; após a API ficar saudável, reative-o e use Run workflow selecionando `main`. Isso garante que o frontend novo não utilize os endpoints antes de a API estar atualizada. Não é necessário alterar o código do mobile.

## Roteiro de testes manuais

1. No cadastro do prestador, digite um CEP válido e confira o preenchimento de rua, bairro, cidade e UF. Preencha o número/complemento. Troque rapidamente o CEP e confirme que a resposta anterior não substitui o novo endereço.
2. Teste CEP inexistente e consulta indisponível: deve aparecer mensagem e o preenchimento manual continuar disponível. Repita no endereço opcional do cliente e na edição do perfil.
3. Em cada papel, selecione uma foto JPG/PNG, confira o resultado no perfil e no cabeçalho e recarregue a página. Substitua e remova. Confirme a foto pública do prestador na busca e nos detalhes.
4. Tente arquivo inválido e upload acima do limite. Verifique que outra conta não consegue consultar ou alterar a foto/endereço do cliente.
5. Crie um agendamento com dois serviços e descrição; confira o resumo, os detalhes do cliente e a solicitação recebida pelo prestador. A reserva deve consumir somente uma vaga.
6. Confira o nome do cliente e tipo/modelo do veículo na listagem do prestador. Abra Ver detalhes e confira todos os serviços e a descrição.
7. Edite capacidade e bloqueio de um horário futuro. Tente reduzir abaixo das reservas existentes: a API deve recusar sem alterar os dados. Mova um horário livre para outra data/hora e confirme a atualização na busca do cliente.
8. Tente mudar data/hora com agendamento vinculado: a API deve recusar. Teste conflito com outro horário do mesmo prestador.
9. Repita confirmação, cancelamento, conclusão e remarcação, verificando serviços, descrição e vagas. Confira também agendamentos antigos e envio no formato antigo com `especialidadeId`.
10. Confira a agenda nos tamanhos de desktop e celular, os sete dias da semana e as cores das ações. No perfil público, confirme que Adicionar não aparece nas especialidades.

A validação automatizada utiliza PostgreSQL isolado e tokens simulados apenas nos testes. O roteiro com login real Firebase e a infraestrutura publicada deve ser executado pela equipe após aprovação desta branch.

## Verificações executadas

- API: `mvnw verify` com Java 25 e PostgreSQL 16 temporário isolado, 262 testes aprovados sem falhas ou testes pulados, incluindo a suíte existente de concorrência. O JAR foi gerado.
- Os cenários novos cobrem o JSON real com vários serviços e descrição, consumo de uma vaga, leitura de registro legado, edição de horário livre/vinculado, persistência de foto/endereço, arquivo inválido/tamanho excedido e privacidade das fotos.
- Web: lint, TypeScript e build de produção aprovados; 30 testes de autenticação e 5 testes do proxy aprovados, incluindo multipart e resposta binária.
- Renderização dos componentes reais de serviços, endereço, fotos e edição de horário verificada; a regressão dos sete dias da agenda também passou. Consulta de CEP verificada com respostas simuladas de sucesso e CEP inexistente.
- Não foram usados bancos de desenvolvimento/produção nem criadas contas Firebase reais. Os testes de navegador com login real e a implantação AWS/Vercel permanecem no roteiro manual acima.
