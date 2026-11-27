# RU UnB (BMVC + Bottle + SQLite)

App do Restaurante Universitário feito sobre o template BMVC, seguindo o diagrama de casos de uso e o diagrama de classes.

- **Aluno:** cria a conta (nome completo, e-mail institucional e senha), entra no app, consulta saldo e dados, recarrega o saldo (simulação, por PIX ou cartão de crédito salvo) e vê o cardápio semanal. Na aba **Perfil** troca foto, nome e e-mail e adiciona/remove cartões.
- **Admin:** entra no app, vê quem está cadastrado e quem está online (tela inicial), cadastra, edita e exclui alunos, cadastra e exclui outros admins e publica o cardápio da semana em PDF. Na aba **Perfil** troca a própria foto, nome e e-mail; nenhum admin altera os dados de outro.

## Como rodar

Local (num ambiente virtual):

    python3 -m venv .venv
    source .venv/bin/activate
    pip install -r requirements.txt     # bottle, eventlet, python-socketio
    python3 route.py                    # http://localhost:8080

O `route.py` sobe o servidor do **eventlet**, que atende as páginas do Bottle e o WebSocket (Socket.IO) na mesma porta.

Docker (como no template):

    docker build -t bmvci .
    docker run -d -p 8080:8080 -v $(pwd):/bmeta bmvci

O banco (`app/controllers/db/ru.db`) e os PDFs (`app/uploads/cardapios/`) são criados na primeira execução e ficam na pasta do projeto.

## Contas de exemplo (criadas só na primeira execução)

| Perfil | E-mail                    | Senha    |
|--------|---------------------------|----------|
| Aluno  | maria.souza@aluno.unb.br  | aluno123 |
| Admin  | admin@unb.br              | admin123 |

Para não criar essas contas: `RU_SEED=0 python3 route.py`. Há um PDF para testar o envio em `exemplos/cardapio_exemplo.pdf`.

## Requisitos do BMVC IV e onde estão

| Requisito | Onde ver no app | Código |
|-----------|-----------------|--------|
| **CRUD completo** de um modelo próprio (`Aluno`) | Admin > Usuários: **Cadastrar usuário** (C), tabela (R), **Editar** (U: nome, e-mail e nova senha), **Excluir** (D) | `Admin.cadastrar_aluno / listar_usuarios / editar_aluno / excluir_aluno`, `admin_usuarios.tpl` |
| Outros modelos servidos em páginas | Carteira (saldo e recarga), Cartões (Perfil), Cardápio (PDF) | `carteira_ru.py`, `cartao_credito.py`, `cardapio_semanal.py` |
| **Login** e **páginas restritas** | `/login`; sem sessão, `/painel`, `/admin`, `/cardapio`, `/perfil` voltam para o login; aluno não abre páginas de admin | `Application._exigir`, `sessoes.py`, `seguranca.py` (PBKDF2) |
| **WebSocket** (atualização assíncrona em tempo real) | Indicador **Ao vivo** no topo; ver roteiro abaixo | `app/controllers/tempo_real.py` (servidor), `app/static/js/ru.js` (cliente) |
| **CSS e JS** próprios | `ru.css` (layout, tíquete do saldo, pop-ups, animações) e `ru.js` (máscaras, pop-ups, cartão via fetch, WebSocket) | `app/static/` |

### O que acontece em tempo real (WebSocket)

Só usuários logados conectam: o servidor confere o cookie de sessão ao abrir o WebSocket e recusa quem não tem login.

| Ação | Quem vê na hora, sem recarregar |
|------|----------------------------------|
| Aluno entra ou sai do app | Admins: status **Online/Offline** na tabela |
| Aluno faz uma recarga | O próprio aluno em outras abas/aparelhos (saldo e movimentações) e os admins (coluna Saldo) |
| Aluno se cadastra / admin cadastra, edita ou exclui alguém | Admins: tabelas e contagem de usuários |
| Admin edita nome/e-mail de um aluno | O aluno: nome e e-mail no painel, com um aviso |
| Admin redefine a senha ou exclui um aluno | O aluno é desconectado e vai para o login com o motivo |
| Admin publica um cardápio | Quem está na página do cardápio vê o PDF novo; os demais alunos recebem um aviso |
| Logout | As outras abas da mesma sessão vão para o login |

**Roteiro para demonstrar:** abra o admin numa janela e a aluna (`maria.souza@aluno.unb.br`) numa janela anônima, lado a lado. Faça uma recarga como aluna e veja o saldo mudar na tabela do admin; edite o nome dela como admin e veja o painel dela mudar; publique um cardápio com a aluna na aba Cardápio; por fim, exclua a aluna e veja ela ser levada ao login.

## Do diagrama para o código

| Classe (diagrama)  | Arquivo                              | Observações |
|--------------------|--------------------------------------|-------------|
| `Aluno`            | `app/models/aluno.py`                | `realizar_recarga(valor) -> bool`, `consultar_saldo() -> float` |
| `Admin`            | `app/models/admin.py`                | `atualizar_cardapio(cardapio) -> str` |
| `CarteiraRU`       | `app/models/carteira_ru.py`          | `adicionar_credito`, `debitar_refeicao`; saldo nunca fica negativo |
| `CardapioSemanal`  | `app/models/cardapio_semanal.py`     | `carregar_documento(url)`, `exibir_cardapio()`; aceita PDF (ver `FORMATOS_ACEITOS`) |
| (apoio) `perfil` | `app/models/perfil.py` | validação de nome/e-mail/senha e foto, comuns a aluno e admin |
| (apoio) `CartaoCredito` | `app/models/cartao_credito.py`  | valida e guarda os cartões do aluno **sem** número completo nem CVV |

Fora do diagrama, foram necessários: `seguranca.py` (hash de senha), `sessoes.py` (login) e `db.py` (SQLite).

Controllers: `app/controllers/application.py` (páginas) e `app/controllers/tempo_real.py` (WebSocket). Rotas: `route.py`. Telas: `app/views/html/*.tpl`. Estilo e scripts: `app/static/css/ru.css`, `app/static/js/ru.js` (o cliente Socket.IO fica em `app/static/js/vendor/`, servido localmente).

## Decisões

- **Valores em centavos** no banco (INTEGER), para evitar erro de arredondamento. As classes expõem `float`, como no diagrama.
- **Recarga simulada:** mínimo de R$ 1,00 (`Aluno.VALOR_MIN`) e sem máximo. Nenhum pagamento real acontece. Na forma de pagamento, "+ Novo cartão de crédito…" abre um pop-up; ao salvar, o cartão entra nas opções (ex.: `Nubank •••• 1111`) e já fica selecionado. Número de teste: `4111 1111 1111 1111`.
- **Cartões salvos:** o banco guarda só bandeira, 4 últimos dígitos, apelido, titular e validade. O número completo e o CVV nunca são gravados. Cada aluno pode ter até 5 cartões; eles são adicionados pela forma de pagamento (painel) ou pelo Perfil, e removidos no Perfil. A bandeira é detectada pelo número (Visa, Mastercard, Amex); o nome do banco vem do apelido que o aluno digita.
- **Cadastro pelo admin:** botão "Cadastrar usuário" na tela de Usuários (aluno ou administrador), com a senha inicial definida pelo admin. Admins recebem identificador automático (ADM002, ADM003...).
- **Edição de aluno pelo admin:** corrige nome e e-mail e, se preenchida, define uma nova senha (útil quando o aluno esquece a senha); nesse caso o aluno é desconectado de todos os aparelhos. A foto continua sendo trocada só pelo próprio aluno. Admins não editam os dados de outros admins.
- **Cadastro:** o e-mail precisa terminar em `unb.br` (`DOMINIO_INSTITUCIONAL` em `aluno.py`), mas o sistema não confirma que o e-mail é do aluno. Como o formulário não pede matrícula, cada aluno recebe um **Código RU** gerado pelo sistema (ex.: RU482913), guardado no atributo `matricula`.
- **Senha:** o diagrama não tem esse campo, mas a autenticação exige. Fica só no banco (PBKDF2), não nas classes.
- **Cardápio:** só PDF, até 10 MB, validado pelo conteúdo do arquivo. Só usuários logados acessam o arquivo. O último PDF enviado é o vigente e os anteriores ficam listados para o admin.
- **Débito de refeição** (`CarteiraRU.debitar_refeicao`) existe na classe, mas não tem tela, pois não consta nos casos de uso.
- Formulários têm proteção CSRF e o `debug=True` do `route.py` é do template: desligue fora de testes.
- **Exclusão de usuários:** um admin não pode excluir a própria conta (assim sempre sobra pelo menos um). Excluir um aluno (formado ou desligado) apaga também saldo, histórico e cartões; o pop-up de confirmação mostra o saldo que será perdido. Em ambos os casos as sessões abertas da pessoa são encerradas. O histórico de cardápios guarda o identificador de quem publicou e esses identificadores não são reaproveitados.
- **Foto de perfil** (aluno e admin): PNG, JPG ou WebP de até 2 MB, conferido pelo conteúdo do arquivo. Fica em `app/uploads/fotos/` com nome aleatório e só é servida para quem está logado (`/perfil/foto/...`).
- **Valor da recarga:** o campo formata enquanto se digita (`120000000` vira `R$ 120.000.000` e, ao sair do campo, `R$ 120.000.000,00`); o servidor aceita esse formato e também `20`, `20,5` ou `20.50`.
