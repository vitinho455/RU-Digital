document.addEventListener('DOMContentLoaded', function () {
    // Só dígitos, com a formatação que o campo pedir
    function mascara(id, formatar) {
        var campo = document.getElementById(id);
        if (!campo) return;
        campo.addEventListener('input', function () {
            campo.value = formatar(campo.value.replace(/\D/g, ''));
        });
    }
    mascara('numero', function (d) { return d.slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 '); });
    mascara('validade', function (d) { d = d.slice(0, 4); return d.length > 2 ? d.slice(0, 2) + '/' + d.slice(2) : d; });
    mascara('cvv', function (d) { return d.slice(0, 4); });

    // Valor em reais: "120000000" vira "R$ 120.000.000" ao digitar e "R$ 120.000.000,00" ao sair do campo.
    // Os pontos de milhar são colocados sozinhos; vírgula (ou ponto) digitada separa os centavos.
    function formatarReais(texto, completar) {
        var limpo = texto.replace(/^\s*R\$/i, '').replace(/[^\d,]/g, '');
        var virgula = limpo.indexOf(',');
        var inteiro = (virgula < 0 ? limpo : limpo.slice(0, virgula)).replace(/^0+(?=\d)/, '').slice(0, 12);
        var centavos = virgula < 0 ? null : limpo.slice(virgula + 1).replace(/,/g, '').slice(0, 2);
        if (!inteiro && centavos === null) return '';
        if (completar) centavos = ((centavos || '') + '00').slice(0, 2);
        var reais = (inteiro || '0').replace(/\B(?=(\d{3})+(?!\d))/g, '.');
        return 'R$ ' + reais + (centavos === null ? '' : ',' + centavos);
    }
    document.querySelectorAll('[data-dinheiro]').forEach(function (campo) {
        // O ponto digitado (ou colado em "25.50") vale como vírgula: os pontos de milhar quem põe é a máscara.
        campo.addEventListener('beforeinput', function (evento) {
            var dado = evento.data;
            if (!dado || dado.indexOf('.') < 0 || campo.value.indexOf(',') >= 0) return;
            if (dado === '.' || /^\d+\.\d{1,2}$/.test(dado)) {
                evento.preventDefault();
                campo.setRangeText(dado.replace('.', ','), campo.selectionStart, campo.selectionEnd, 'end');
                campo.dispatchEvent(new Event('input', { bubbles: true }));
            }
        });
        campo.addEventListener('input', function () {
            // Mantém o cursor depois do mesmo dígito em que ele estava
            var antes = campo.value.slice(0, campo.selectionStart).replace(/^\s*R\$/i, '').replace(/[^\d,]/g, '').length;
            var novo = formatarReais(campo.value, false);
            campo.value = novo;
            var pos = novo.indexOf('R$ ') === 0 ? 3 : 0, contados = 0;
            while (pos < novo.length && contados < antes) {
                if (/[\d,]/.test(novo[pos])) contados++;
                pos++;
            }
            campo.setSelectionRange(pos, pos);
        });
        campo.addEventListener('blur', function () { campo.value = formatarReais(campo.value, true); });
        campo.value = formatarReais(campo.value, true);
    });

    // Perfil: prévia da foto escolhida; "Remover foto atual" esconde a foto
    var campoFoto = document.getElementById('foto');
    var previa = document.getElementById('foto-previa');
    var semFoto = document.getElementById('foto-iniciais');
    var removerFoto = document.getElementById('remover-foto');
    if (campoFoto && previa && semFoto) {
        var urlPrevia = null;
        function mostrarFoto(src) {
            previa.hidden = !src;
            semFoto.hidden = !!src;
            if (src) previa.src = src;
        }
        campoFoto.addEventListener('change', function () {
            if (urlPrevia) URL.revokeObjectURL(urlPrevia);
            urlPrevia = campoFoto.files[0] ? URL.createObjectURL(campoFoto.files[0]) : null;
            if (urlPrevia && removerFoto) removerFoto.checked = false;
            mostrarFoto(urlPrevia || (removerFoto && removerFoto.checked ? '' : previa.dataset.original));
        });
        if (removerFoto) removerFoto.addEventListener('change', function () {
            if (removerFoto.checked) {
                campoFoto.value = '';
                if (urlPrevia) { URL.revokeObjectURL(urlPrevia); urlPrevia = null; }
            }
            mostrarFoto(removerFoto.checked ? '' : previa.dataset.original);
        });
    }

    // "Mostrar senha": o checkbox indica o id do campo
    document.querySelectorAll('[data-mostrar-senha]').forEach(function (caixa) {
        caixa.addEventListener('change', function () {
            document.getElementById(caixa.dataset.mostrarSenha).type = caixa.checked ? 'text' : 'password';
        });
    });

    // Pop-ups (<dialog>): botões que abrem e fecham; Esc também fecha.
    // Os cliques são tratados no documento porque as linhas das tabelas do admin são recriadas pelo WebSocket.
    function preencher(dialogo, dados) {
        dialogo.querySelectorAll('[data-campo]').forEach(function (el) { el.textContent = dados[el.dataset.campo] || ''; });
    }
    document.addEventListener('click', function (evento) {
        var botao = evento.target.closest('button');
        if (!botao) return;
        var d = botao.dataset, dialogo;
        if (d.abrirDialogo) {
            document.getElementById(d.abrirDialogo).showModal();
        } else if (botao.hasAttribute('data-fechar-dialogo')) {
            botao.closest('dialog').close();
        } else if (botao.hasAttribute('data-editar-aluno')) {
            dialogo = document.getElementById('dialogo-editar-aluno');
            var form = document.getElementById('form-editar-aluno');
            form.action = '/admin/alunos/' + encodeURIComponent(d.matricula) + '/editar';
            form.nome.value = d.nome;
            form.email.value = d.email;
            form.senha.value = '';
            var erroAntigo = form.querySelector('.aviso.erro');
            if (erroAntigo) erroAntigo.remove();
            preencher(dialogo, d);
            dialogo.showModal();
        } else if (botao.hasAttribute('data-excluir-aluno')) {
            dialogo = document.getElementById('dialogo-excluir-aluno');
            document.getElementById('form-excluir-aluno').action = '/admin/alunos/' + encodeURIComponent(d.matricula) + '/excluir';
            preencher(dialogo, d);
            dialogo.showModal();
        } else if (botao.hasAttribute('data-excluir-admin')) {
            dialogo = document.getElementById('dialogo-excluir-admin');
            document.getElementById('form-excluir-admin').action = '/admin/admins/' + encodeURIComponent(d.id) + '/excluir';
            preencher(dialogo, d);
            dialogo.showModal();
        }
    });
    var reaberto = document.querySelector('dialog[data-abrir]');   // o servidor devolveu um erro de formulário
    if (reaberto) reaberto.showModal();

    // Novo cartão: no painel, a opção "+ Novo cartão" da forma de pagamento abre o pop-up e, ao salvar,
    // o cartão entra nas opções já selecionado. No perfil, o botão "+ Adicionar cartão" abre o mesmo pop-up.
    var selecao = document.getElementById('pagamento');
    var dialogo = document.getElementById('dialogo-cartao');
    var formCartao = document.getElementById('form-cartao');
    if (dialogo && formCartao) {
        var erro = document.getElementById('erro-cartao');

        function mostrarErro(texto) { erro.textContent = texto; erro.hidden = false; }
        function abrirCartao() {
            formCartao.reset();
            erro.hidden = true;
            dialogo.showModal();
            document.getElementById('numero').focus();
        }

        if (selecao) {
            var anterior = selecao.value;
            selecao.addEventListener('change', function () {
                if (selecao.value !== 'novo') { anterior = selecao.value; return; }
                selecao.value = anterior;          // se cancelar, continua na opção de antes
                abrirCartao();
            });
        }
        document.querySelectorAll('[data-novo-cartao]').forEach(function (botao) {
            botao.addEventListener('click', abrirCartao);
        });

        formCartao.addEventListener('submit', function (evento) {
            evento.preventDefault();
            var botao = formCartao.querySelector('button[type=submit]');
            botao.disabled = true;
            erro.hidden = true;
            fetch(formCartao.action, {
                method: 'POST', body: new FormData(formCartao), credentials: 'same-origin',
                headers: { 'X-Requested-With': 'fetch', 'Accept': 'application/json' }
            }).then(function (resposta) {
                return resposta.json().then(function (dados) { return { ok: resposta.ok, dados: dados }; });
            }).then(function (res) {
                if (res.ok && res.dados.ok) {
                    formCartao.reset();        // apaga número e código do formulário
                    if (formCartao.dataset.origem === 'perfil') {
                        window.location.href = '/perfil';
                    } else {
                        var valor = document.getElementById('valor').value;
                        window.location.href = '/painel?' + new URLSearchParams({ valor: valor, pagamento: 'cartao:' + res.dados.id });
                    }
                } else {
                    mostrarErro(res.dados.erro || 'Não foi possível salvar o cartão.');
                }
            }).catch(function () {
                mostrarErro('Não foi possível salvar o cartão. Recarregue a página e tente de novo.');
            }).finally(function () { botao.disabled = false; });
        });

        // Limpa o endereço (valor e cartão escolhidos voltam preenchidos só uma vez)
        if (selecao && window.location.search) history.replaceState(null, '', window.location.pathname);
    }

    // ------------------------------------------------------------------------------------------
    // Tempo real (WebSocket via Socket.IO). O servidor avisa quando algo muda e a página se atualiza
    // sozinha, sem recarregar. Só conecta quem está logado (o servidor confere o cookie de sessão).
    if (document.body.hasAttribute('data-tempo-real') && window.io) {
        var meuTipo = document.body.dataset.tipo, meuId = document.body.dataset.usuario;
        var indicador = document.getElementById('ao-vivo');
        var avisos = document.getElementById('avisos-tempo-real');
        var socket = io({ transports: ['websocket', 'polling'] });

        function estado(nome, texto) {
            if (!indicador) return;
            indicador.dataset.estado = nome;
            indicador.textContent = texto;
        }
        socket.on('connect', function () { estado('conectado', 'Ao vivo'); });
        socket.on('disconnect', function () { estado('desconectado', 'Reconectando…'); });
        socket.on('connect_error', function () { estado('desconectado', 'Sem conexão'); });

        // Aviso flutuante que some sozinho
        function avisar(texto, link) {
            if (!avisos) return;
            var item = document.createElement('div');
            item.className = 'aviso-tempo-real';
            item.textContent = texto;
            if (link) {
                var a = document.createElement('a');
                a.href = link.href;
                a.textContent = link.texto;
                item.appendChild(document.createTextNode(' '));
                item.appendChild(a);
            }
            avisos.appendChild(item);
            setTimeout(function () { item.classList.add('saindo'); }, 6000);
            setTimeout(function () { item.remove(); }, 6600);
        }
        function destacar(el) {
            if (!el) return;
            el.classList.remove('destaque-tempo-real');
            void el.offsetWidth;             // reinicia a animação
            el.classList.add('destaque-tempo-real');
        }
        function texto(id, valor) {
            var el = document.getElementById(id);
            if (el && el.textContent !== valor) { el.textContent = valor; destacar(el); }
        }
        // Cria um elemento com classe e texto (textContent: nada vindo do servidor vira HTML)
        function el(tag, classe, conteudo) {
            var e = document.createElement(tag);
            if (classe) e.className = classe;
            if (conteudo !== undefined) e.textContent = conteudo;
            return e;
        }
        function botao(rotulo, classe, dados, aria) {
            var b = el('button', classe, rotulo);
            b.type = 'button';
            b.setAttribute('aria-label', aria);
            Object.keys(dados).forEach(function (k) { b.setAttribute(k, dados[k]); });
            return b;
        }
        function status(online) {
            var td = el('td');
            var s = el('span', 'status', online ? 'Online' : 'Offline');
            s.dataset.online = online ? '1' : '0';
            td.appendChild(s);
            return td;
        }

        // Saída forçada: conta excluída, senha redefinida ou logout em outra aba
        socket.on('sessao_encerrada', function (dados) {
            socket.disconnect();
            window.location.href = '/login?motivo=' + encodeURIComponent(dados.motivo);
        });

        // Aluno: saldo e movimentações (recarga feita em outra aba ou aparelho)
        socket.on('carteira', function (dados) {
            texto('saldo', dados.saldo);
            texto('saldo-anterior', dados.anterior);
            var corpo = document.getElementById('corpo-historico');
            if (!corpo) return;
            corpo.replaceChildren.apply(corpo, dados.historico.map(function (t) {
                var tr = el('tr');
                tr.appendChild(el('td', '', t.data));
                tr.appendChild(el('td', '', t.descricao));
                var recarga = t.tipo === 'recarga';
                tr.appendChild(el('td', 'num ' + (recarga ? 'entrada-valor' : 'saida-valor'), (recarga ? '+ ' : '- ') + t.valor));
                tr.appendChild(el('td', 'num', t.saldo));
                return tr;
            }));
            document.getElementById('tabela-historico').hidden = dados.historico.length === 0;
            document.getElementById('sem-historico').hidden = dados.historico.length > 0;
            if (corpo.firstChild) destacar(corpo.firstChild);
        });

        // Aluno: nome e e-mail alterados (pelo próprio aluno em outra aba ou pela administração)
        socket.on('perfil', function (dados) {
            texto('aluno-nome', dados.nome);
            texto('aluno-primeiro-nome', dados.nome.split(' ')[0]);
            texto('aluno-email', dados.email);
            if (dados.por_admin) avisar('A administração do RU atualizou os seus dados cadastrais.');
        });

        // Admin: tabelas de usuários (cadastros, exclusões, recargas, quem está online)
        socket.on('usuarios', function (dados) {
            var corpoAlunos = document.getElementById('corpo-alunos');
            var corpoAdmins = document.getElementById('corpo-admins');
            if (!corpoAlunos || !corpoAdmins) return;
            corpoAlunos.replaceChildren.apply(corpoAlunos, dados.alunos.map(function (a) {
                var tr = el('tr');
                tr.appendChild(status(a.online));
                [a.nome, a.email, a.matricula, a.cadastro].forEach(function (v) { tr.appendChild(el('td', '', v)); });
                tr.appendChild(el('td', 'num', a.saldo));
                var acoes = el('td', 'num acoes-linha');
                acoes.appendChild(botao('Editar', 'link', { 'data-editar-aluno': '', 'data-matricula': a.matricula,
                    'data-nome': a.nome, 'data-email': a.email }, 'Editar ' + a.nome));
                acoes.appendChild(document.createTextNode(' '));
                acoes.appendChild(botao('Excluir', 'link perigo', { 'data-excluir-aluno': '', 'data-matricula': a.matricula,
                    'data-nome': a.nome, 'data-email': a.email, 'data-saldo': a.saldo }, 'Excluir ' + a.nome));
                tr.appendChild(acoes);
                return tr;
            }));
            corpoAdmins.replaceChildren.apply(corpoAdmins, dados.admins.map(function (a) {
                var tr = el('tr'), eu = a.id_admin === meuId;
                tr.appendChild(status(a.online));
                var nome = el('td', '', a.nome);
                if (eu) { nome.appendChild(document.createTextNode(' ')); nome.appendChild(el('span', 'etiqueta', 'você')); }
                tr.appendChild(nome);
                tr.appendChild(el('td', '', a.email));
                tr.appendChild(el('td', '', a.id_admin));
                var acoes = el('td', 'num acoes-linha');
                if (!eu) acoes.appendChild(botao('Excluir', 'link perigo', { 'data-excluir-admin': '', 'data-id': a.id_admin,
                    'data-nome': a.nome, 'data-email': a.email }, 'Excluir ' + a.nome));
                tr.appendChild(acoes);
                return tr;
            }));
            document.getElementById('tabela-alunos').hidden = dados.alunos.length === 0;
            document.getElementById('sem-alunos').hidden = dados.alunos.length > 0;
            var na = dados.alunos.length, nd = dados.admins.length;
            document.getElementById('contagem').textContent = na + (na === 1 ? ' aluno' : ' alunos') + ' e ' +
                nd + (nd === 1 ? ' administrador' : ' administradores') + ' no sistema.';
        });

        // Todos: novo cardápio publicado
        socket.on('cardapio', function (dados) {
            var moldura = document.getElementById('cardapio-moldura');
            if (moldura) {                       // página do cardápio aberta: troca o PDF na hora
                var obj = el('object');
                obj.type = 'application/pdf';
                obj.data = dados.url;
                obj.setAttribute('aria-label', 'Cardápio semanal em PDF');
                moldura.replaceChildren(obj);
                document.querySelectorAll('[data-link-cardapio]').forEach(function (a) { a.href = dados.url; });
                document.getElementById('cardapio-publicado').hidden = false;
            }
            var atual = document.getElementById('cardapio-atual');
            if (atual) atual.hidden = false;
            if (document.getElementById('cardapio-vazio')) document.getElementById('cardapio-vazio').hidden = true;
            texto('cardapio-data', dados.publicado);
            var lista = document.getElementById('lista-anteriores');
            if (lista) {                         // gestão do cardápio (admin)
                lista.replaceChildren.apply(lista, dados.anteriores.map(function (c) {
                    var li = el('li'), a = el('a', '', 'PDF de ' + c.publicado);
                    a.href = c.url; a.target = '_blank'; a.rel = 'noopener';
                    li.appendChild(a);
                    return li;
                }));
                document.getElementById('secao-anteriores').hidden = dados.anteriores.length === 0;
            }
            if (moldura) avisar('O cardápio foi atualizado agora.');
            else if (meuTipo === 'aluno') avisar('Novo cardápio da semana publicado.', { href: '/cardapio', texto: 'Ver cardápio' });
        });
    }
});
