% rebase('app/views/html/base', titulo='Usuários cadastrados', ativo='admin', sessao=sessao, flash=flash)
<div class="cabecalho">
    <h1>Usuários cadastrados</h1>
    <button type="button" class="primario" data-abrir-dialogo="dialogo-usuario">Cadastrar usuário</button>
</div>
<p class="nota" id="contagem">{{len(alunos)}} {{'aluno' if len(alunos) == 1 else 'alunos'}} e {{len(admins)}} {{'administrador' if len(admins) == 1 else 'administradores'}} no sistema.</p>
<p class="nota contagem">Esta lista se atualiza sozinha: cadastros, recargas e quem está online aparecem aqui na hora.</p>

<section aria-labelledby="titulo-alunos">
    <h2 id="titulo-alunos">Alunos</h2>
    <div class="rolagem" id="tabela-alunos" {{'' if alunos else 'hidden'}}>
        <table>
            <thead><tr><th scope="col">Status</th><th scope="col">Nome</th><th scope="col">E-mail</th><th scope="col">Código RU</th><th scope="col">Cadastro em</th><th scope="col" class="num">Saldo</th><th scope="col" class="num">Ações</th></tr></thead>
            <tbody id="corpo-alunos">
            % for a in alunos:
                <tr>
                    <td><span class="status" data-online="{{'1' if a['online'] else '0'}}">{{'Online' if a['online'] else 'Offline'}}</span></td>
                    <td>{{a['nome']}}</td>
                    <td>{{a['email']}}</td>
                    <td>{{a['matricula']}}</td>
                    <td>{{a['cadastro']}}</td>
                    <td class="num">{{a['saldo']}}</td>
                    <td class="num acoes-linha">
                        <button type="button" class="link" data-editar-aluno data-matricula="{{a['matricula']}}" data-nome="{{a['nome']}}" data-email="{{a['email']}}" aria-label="Editar {{a['nome']}}">Editar</button>
                        <button type="button" class="link perigo" data-excluir-aluno data-matricula="{{a['matricula']}}" data-nome="{{a['nome']}}" data-email="{{a['email']}}" data-saldo="{{a['saldo']}}" aria-label="Excluir {{a['nome']}}">Excluir</button>
                    </td>
                </tr>
            % end
            </tbody>
        </table>
    </div>
    <p class="vazio" id="sem-alunos" {{'hidden' if alunos else ''}}>Nenhum aluno se cadastrou ainda.</p>
</section>

<section aria-labelledby="titulo-admins" class="secao">
    <h2 id="titulo-admins">Administradores</h2>
    <div class="rolagem">
        <table>
            <thead><tr><th scope="col">Status</th><th scope="col">Nome</th><th scope="col">E-mail</th><th scope="col">Identificador</th><th scope="col" class="num">Ações</th></tr></thead>
            <tbody id="corpo-admins">
            % for a in admins:
                % eu = a['id_admin'] == sessao['usuario_id']
                <tr>
                    <td><span class="status" data-online="{{'1' if a['online'] else '0'}}">{{'Online' if a['online'] else 'Offline'}}</span></td>
                    <td>{{a['nome']}}{{!' <span class="etiqueta">você</span>' if eu else ''}}</td>
                    <td>{{a['email']}}</td>
                    <td>{{a['id_admin']}}</td>
                    <td class="num acoes-linha">
                        % if not eu:
                        <button type="button" class="link perigo" data-excluir-admin data-id="{{a['id_admin']}}" data-nome="{{a['nome']}}" data-email="{{a['email']}}" aria-label="Excluir {{a['nome']}}">Excluir</button>
                        % end
                    </td>
                </tr>
            % end
            </tbody>
        </table>
    </div>
</section>

<dialog id="dialogo-editar-aluno" aria-labelledby="titulo-editar-aluno" {{!'data-abrir="1"' if erro_edicao else ''}}>
    <form method="post" action="/admin/alunos/{{edicao['matricula']}}/editar" class="formulario" id="form-editar-aluno">
        <input type="hidden" name="csrf" value="{{sessao['csrf']}}">
        <h2 id="titulo-editar-aluno">Editar aluno <span data-campo="matricula">{{edicao['matricula']}}</span></h2>
        % if erro_edicao:
        <p class="aviso erro" role="alert">{{erro_edicao}}</p>
        % end
        <label for="nome-editar">Nome completo</label>
        <input id="nome-editar" name="nome" value="{{edicao['nome']}}" maxlength="100" required>
        <label for="email-editar">E-mail institucional</label>
        <input id="email-editar" name="email" type="email" value="{{edicao['email']}}" maxlength="120" required>
        <p class="ajuda">Precisa terminar em @{{dominio}}.</p>
        <label for="senha-editar">Nova senha (opcional)</label>
        <input id="senha-editar" name="senha" type="password" autocomplete="new-password" minlength="{{senha_min}}">
        <p class="ajuda">Deixe em branco para manter a senha atual. Se preencher (mínimo de {{senha_min}} caracteres), o aluno é desconectado e precisa entrar com a nova senha.</p>
        <label class="opcao"><input type="checkbox" data-mostrar-senha="senha-editar"> Mostrar senha</label>
        <div class="acoes">
            <button type="button" class="secundario" data-fechar-dialogo>Cancelar</button>
            <button type="submit" class="primario">Salvar alterações</button>
        </div>
    </form>
</dialog>

<dialog id="dialogo-excluir-aluno" aria-labelledby="titulo-excluir-aluno">
    <form method="post" action="" class="formulario" id="form-excluir-aluno">
        <input type="hidden" name="csrf" value="{{sessao['csrf']}}">
        <h2 id="titulo-excluir-aluno">Excluir aluno?</h2>
        <p><strong data-campo="nome"></strong> (<span data-campo="email"></span>, <span data-campo="matricula"></span>) perde o acesso ao app na hora.
            O saldo de <strong data-campo="saldo"></strong>, o histórico de movimentações e os cartões salvos também são apagados.
            Essa ação não pode ser desfeita.</p>
        <div class="acoes">
            <button type="button" class="secundario" data-fechar-dialogo>Cancelar</button>
            <button type="submit" class="primario perigo">Excluir aluno</button>
        </div>
    </form>
</dialog>

<dialog id="dialogo-excluir-admin" aria-labelledby="titulo-excluir-admin">
    <form method="post" action="" class="formulario" id="form-excluir-admin">
        <input type="hidden" name="csrf" value="{{sessao['csrf']}}">
        <h2 id="titulo-excluir-admin">Excluir administrador?</h2>
        <p><strong data-campo="nome"></strong> (<span data-campo="email"></span>) perde o acesso ao app na hora. Essa ação não pode ser desfeita.</p>
        <div class="acoes">
            <button type="button" class="secundario" data-fechar-dialogo>Cancelar</button>
            <button type="submit" class="primario perigo">Excluir administrador</button>
        </div>
    </form>
</dialog>

<dialog id="dialogo-usuario" aria-labelledby="titulo-dialogo-usuario" {{!'data-abrir="1"' if erro else ''}}>
    <form method="post" action="/admin/usuarios" class="formulario">
        <input type="hidden" name="csrf" value="{{sessao['csrf']}}">
        <h2 id="titulo-dialogo-usuario">Cadastrar usuário</h2>
        % if erro:
        <p class="aviso erro" role="alert">{{erro}}</p>
        % end
        <fieldset class="tipo">
            <legend>Tipo de usuário</legend>
            <label class="opcao"><input type="radio" name="tipo" value="aluno" {{'checked' if form['tipo'] == 'aluno' else ''}}> Aluno</label>
            <label class="opcao"><input type="radio" name="tipo" value="admin" {{'checked' if form['tipo'] == 'admin' else ''}}> Administrador</label>
        </fieldset>
        <label for="nome-usuario">Nome completo</label>
        <input id="nome-usuario" name="nome" value="{{form['nome']}}" maxlength="100" required>
        <label for="email-usuario">E-mail institucional</label>
        <input id="email-usuario" name="email" type="email" value="{{form['email']}}" placeholder="nome@aluno.{{dominio}}" maxlength="120" required>
        <p class="ajuda">Precisa terminar em @{{dominio}}.</p>
        <label for="senha-usuario">Senha inicial</label>
        <input id="senha-usuario" name="senha" type="password" autocomplete="new-password" minlength="{{senha_min}}" required>
        <p class="ajuda">Mínimo de {{senha_min}} caracteres. Informe-a ao usuário.</p>
        <label class="opcao"><input type="checkbox" data-mostrar-senha="senha-usuario"> Mostrar senha</label>
        <div class="acoes">
            <button type="button" class="secundario" data-fechar-dialogo>Cancelar</button>
            <button type="submit" class="primario">Cadastrar</button>
        </div>
    </form>
</dialog>
