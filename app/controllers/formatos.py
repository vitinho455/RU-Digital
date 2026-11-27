"""Formatação de valores para as telas (templates) e para as mensagens do WebSocket."""
from datetime import datetime


def brl(valor: float) -> str:
    texto = f'{valor:,.2f}'.replace(',', '_').replace('.', ',').replace('_', '.')
    return f'R$ {texto}'


def data_br(iso: str) -> str:
    return datetime.fromisoformat(iso).strftime('%d/%m/%Y às %H:%M') if iso else 'não informado'


def iniciais(nome: str) -> str:
    partes = nome.split()
    return (partes[0][0] + (partes[-1][0] if len(partes) > 1 else '')).upper()
