"""Comunicação em tempo real (WebSocket, via Socket.IO).

Só quem tem sessão de login válida consegue conectar. Cada conexão entra em "salas":
  - 'todos'               -> qualquer usuário logado (ex.: novo cardápio publicado)
  - 'admins'              -> administradores (ex.: lista de usuários mudou)
  - 'aluno:<matricula>'   -> as abas abertas de um aluno (ex.: saldo mudou)
  - 'admin:<id>'          -> as abas abertas de um admin
  - 'sessao:<hash>'       -> as abas de uma sessão (para derrubá-las no logout)

O controller (application.py) chama as funções notificar_* depois de cada mudança no banco,
e o ru.js atualiza a página aberta sem recarregar.
"""
import hashlib
from http.cookies import CookieError, SimpleCookie

import socketio

from app.controllers.formatos import brl, data_br
from app.models import sessoes
from app.models.admin import Admin
from app.models.cardapio_semanal import CardapioSemanal

COOKIE = 'ru_sessao'

# async_mode='eventlet': o servidor é o eventlet (ver route.py), que entende WebSocket.
# Sem cors_allowed_origins, só páginas do próprio site podem conectar.
sio = socketio.Server(async_mode='eventlet')

# sid (conexão) -> {'tipo', 'usuario_id', 'sessao'}
_conectados = {}


def _hash(token):
    return hashlib.sha256(token.encode()).hexdigest()


def _token_do_cookie(environ):
    try:
        cookie = SimpleCookie(environ.get('HTTP_COOKIE', ''))
    except CookieError:
        return None
    return cookie[COOKIE].value if COOKIE in cookie else None


def _online():
    return {(c['tipo'], c['usuario_id']) for c in _conectados.values()}


# ----------------------------------------------------------------- eventos

@sio.event
def connect(sid, environ, auth=None):
    token = _token_do_cookie(environ)
    sessao = sessoes.obter(token) if token else None
    if sessao is None:
        return False                      # recusa: sem login, sem WebSocket
    tipo, usuario_id = sessao['tipo'], sessao['usuario_id']
    _conectados[sid] = {'tipo': tipo, 'usuario_id': usuario_id, 'sessao': _hash(token)}
    sio.enter_room(sid, 'todos')
    sio.enter_room(sid, 'admins' if tipo == 'admin' else f'aluno:{usuario_id}')
    if tipo == 'admin':
        sio.enter_room(sid, f'admin:{usuario_id}')
    sio.enter_room(sid, f'sessao:{_hash(token)}')
    notificar_usuarios()                  # o admin vê a pessoa ficar "online"


@sio.event
def disconnect(sid, *motivo):
    if _conectados.pop(sid, None):
        notificar_usuarios()


# --------------------------------------------- avisos enviados pelo servidor

def dados_usuarios():
    """Lista de usuários no formato que o ru.js usa para redesenhar as tabelas do admin."""
    usuarios = Admin.listar_usuarios()
    online = _online()
    return {
        'alunos': [{'matricula': a['matricula'], 'nome': a['nome'], 'email': a['email'],
                    'cadastro': data_br(a['criado_em']), 'saldo': brl(a['saldo']),
                    'online': ('aluno', a['matricula']) in online} for a in usuarios['alunos']],
        'admins': [{'id_admin': a['id_admin'], 'nome': a['nome'], 'email': a['email'],
                    'online': ('admin', a['id_admin']) in online} for a in usuarios['admins']],
    }


def notificar_usuarios():
    sio.emit('usuarios', dados_usuarios(), room='admins')


def notificar_carteira(aluno):
    """Saldo e histórico novos para todas as abas abertas do aluno."""
    carteira = aluno.carteira
    carteira.atualizar()
    sio.emit('carteira', {
        'saldo': brl(carteira.saldo_atual),
        'anterior': brl(carteira.saldo_anterior),
        'historico': [{'data': data_br(t['criado_em']), 'descricao': t['descricao'], 'tipo': t['tipo'],
                       'valor': brl(t['valor']), 'saldo': brl(t['saldo_apos'])}
                      for t in carteira.historico_transacoes],
    }, room=f'aluno:{aluno.matricula}')


def notificar_perfil_aluno(aluno, por_admin=False):
    sio.emit('perfil', {'nome': aluno.nome, 'email': aluno.email, 'por_admin': por_admin},
             room=f'aluno:{aluno.matricula}')


def notificar_cardapio():
    historico = CardapioSemanal.historico(10)
    if not historico:
        return
    sio.emit('cardapio', {
        'url': historico[0].exibir_cardapio(),
        'publicado': data_br(historico[0].enviado_em),
        'anteriores': [{'url': c.url_documento, 'publicado': data_br(c.enviado_em)} for c in historico[1:]],
    }, room='todos')


def _derrubar(sala, motivo):
    """Avisa as abas da sala (que vão para o login) e fecha as conexões delas."""
    sio.emit('sessao_encerrada', {'motivo': motivo}, room=sala)
    for sid in list(_conectados):
        if sala in sio.rooms(sid):
            sio.disconnect(sid)


def encerrar_conta(tipo, usuario_id):
    _derrubar(f'{tipo}:{usuario_id}', 'excluida')


def encerrar_sessao(token):
    _derrubar(f'sessao:{_hash(token)}', 'saiu')


def encerrar_sessoes_aluno(matricula):
    _derrubar(f'aluno:{matricula}', 'senha')
