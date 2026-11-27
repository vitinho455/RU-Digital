import warnings
warnings.filterwarnings('ignore', message=r'\s*Eventlet is deprecated')   # aviso do eventlet ao importar

from importlib.util import find_spec
_faltando = [m for m in ('bottle', 'eventlet', 'socketio') if find_spec(m) is None]
if _faltando:
    raise SystemExit(
        f'Dependências não encontradas: {", ".join(_faltando)}\n'
        'Ative o ambiente virtual e instale as dependências:\n'
        '    source .venv/bin/activate\n'
        '    pip install -r requirements.txt\n'
        'Depois rode de novo: python3 route.py')

import eventlet
eventlet.monkey_patch()      # antes dos outros imports: deixa a biblioteca padrão cooperativa (WebSocket)

import socketio
from app.controllers.application import Application
from app.controllers.tempo_real import sio
from bottle import Bottle, route, run, request, static_file
from bottle import redirect, template, response


app = Bottle()
ctl = Application()


#-----------------------------------------------------------------------------
# Rotas:

@app.route('/static/<filepath:path>')
def serve_static(filepath):
    resposta = static_file(filepath, root='./app/static')
    # Sempre revalida com o servidor: evita o navegador ficar com um ru.js/ru.css antigo
    resposta.set_header('Cache-Control', 'no-cache')
    return resposta

@app.route('/helper')
def helper(info= None):
    return ctl.render('helper')


#-----------------------------------------------------------------------------
# Suas rotas aqui:

@app.route('/')
def inicio():
    return ctl.inicio()

@app.route('/login', method='GET')
def login_form():
    return ctl.login_form()

@app.route('/login', method='POST')
def login():
    return ctl.login()

@app.route('/cadastro', method='GET')
def cadastro_form():
    return ctl.cadastro_form()

@app.route('/cadastro', method='POST')
def cadastro():
    return ctl.cadastro()

@app.route('/logout', method='POST')
def logout():
    return ctl.logout()

# Aluno
@app.route('/painel', method='GET')
def painel():
    return ctl.painel()

@app.route('/recarga', method='POST')
def recarga():
    return ctl.recarregar()

@app.route('/cartoes', method='POST')
def cartoes():
    return ctl.adicionar_cartao()

@app.route('/cartoes/<id_cartao:int>/remover', method='POST')
def cartoes_remover(id_cartao):
    return ctl.remover_cartao(id_cartao)

@app.route('/perfil', method='GET')
def perfil():
    return ctl.perfil()

@app.route('/perfil', method='POST')
def perfil_atualizar():
    return ctl.atualizar_perfil()

@app.route('/perfil/foto/<nome>', method='GET')
def perfil_foto(nome):
    return ctl.foto_perfil(nome)

# Cardápio (aluno e admin)
@app.route('/cardapio', method='GET')
def cardapio():
    return ctl.cardapio()

@app.route('/cardapio/arquivo/<nome>', method='GET')
def arquivo_cardapio(nome):
    return ctl.arquivo_cardapio(nome)

# Admin
@app.route('/admin', method='GET')
def admin():
    return ctl.admin_usuarios()

@app.route('/admin/usuarios', method='POST')
def admin_usuarios_cadastrar():
    return ctl.cadastrar_usuario()

@app.route('/admin/alunos/<matricula>/editar', method='POST')
def admin_alunos_editar(matricula):
    return ctl.editar_aluno(matricula)

@app.route('/admin/alunos/<matricula>/excluir', method='POST')
def admin_alunos_excluir(matricula):
    return ctl.excluir_aluno(matricula)

@app.route('/admin/admins/<id_admin>/excluir', method='POST')
def admin_admins_excluir(id_admin):
    return ctl.excluir_admin(id_admin)

@app.route('/admin/cardapio', method='GET')
def admin_cardapio_gestao():
    return ctl.admin_cardapio()

@app.route('/admin/cardapio', method='POST')
def admin_cardapio():
    return ctl.enviar_cardapio()

# Páginas de erro
@app.error(403)
def erro_403(erro):
    return ctl.erro(403, erro.body)

@app.error(404)
def erro_404(erro):
    return ctl.erro(404, 'Página não encontrada.')



#-----------------------------------------------------------------------------


# O Socket.IO (WebSocket) atende em /socket.io/; o resto vai para o Bottle.
aplicacao = socketio.WSGIApp(sio, app)

if __name__ == '__main__':
    from bottle import debug
    from eventlet import wsgi
    debug(True)
    print('RU UnB em http://localhost:8080 (WebSocket ativo)')
    wsgi.server(eventlet.listen(('0.0.0.0', 8080)), aplicacao, log_output=False)
