% rebase('app/views/html/base', titulo='Cardápio da semana', ativo=('admin-cardapio' if sessao['tipo'] == 'admin' else 'cardapio'), sessao=sessao, flash=flash)
% url = cardapio.exibir_cardapio() if cardapio else ''
<h1>Cardápio da semana</h1>
<div id="cardapio-publicado" {{'' if url else 'hidden'}}>
    <p class="nota">Atualizado em <span id="cardapio-data">{{data_br(cardapio.enviado_em) if url else ''}}</span>.
        <a href="{{url}}" target="_blank" rel="noopener" data-link-cardapio>Abrir o PDF em outra aba</a></p>
    <div class="moldura" id="cardapio-moldura">
        % if url:
        <object data="{{url}}" type="application/pdf" aria-label="Cardápio semanal em PDF">
            <p class="vazio">Seu navegador não mostra PDF aqui. <a href="{{url}}" target="_blank" rel="noopener" data-link-cardapio>Abra o cardápio em outra aba</a>.</p>
        </object>
        % end
    </div>
</div>
<p class="vazio" id="cardapio-vazio" {{'hidden' if url else ''}}>O cardápio desta semana ainda não foi publicado. Ele aparece aqui sozinho assim que for publicado.
    % if sessao['tipo'] == 'admin':
    <a href="/admin/cardapio">Publicar o cardápio</a>
    % end
</p>
