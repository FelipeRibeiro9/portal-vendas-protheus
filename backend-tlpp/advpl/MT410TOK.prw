#Include "Protheus.ch"

/*/{Protheus.doc} MT410TOK
Ponto de entrada na confirmação (TudoOk) do Pedido de Venda - MATA410.

Reaproveita a MESMA regra usada pela API REST (classe TLPP
portal.vendas.model.PedidoValidator), lendo os dados da tela (M-> e aCols).
Assim, o pedido digitado no Protheus e o pedido vindo do portal passam
pelas mesmas validações, e a regra fica em um lugar só.

Quando o pedido vem por ExecAuto (API), as mensagens vão para o log do
ExecAuto (Help sem interface) e a API devolve esse texto ao front-end.

@type user function
@author Felipe Ribeiro
@return logical, .T. permite gravar o pedido
/*/
User Function MT410TOK()
    Local lRet       := .T.
    Local nOpc       := PARAMIXB[1]
    Local oValidator := Nil
    Local jPedido    := Nil

    // Só valida inclusão (3) e alteração (4)
    If nOpc <> 3 .And. nOpc <> 4
        Return .T.
    EndIf

    // Pedidos que não são "Normal" (devolução, beneficiamento...) ficam de fora
    If M->C5_TIPO <> "N"
        Return .T.
    EndIf

    jPedido    := MontaJson()
    oValidator := portal.vendas.model.PedidoValidator():new()

    If !oValidator:validar(jPedido)
        Help(Nil, Nil, "MT410TOK", Nil, oValidator:mensagem(), 1, 0, Nil, Nil, Nil, Nil, Nil, ;
            {"Corrija os itens indicados e confirme novamente."})
        lRet := .F.
    EndIf

Return lRet

/*/{Protheus.doc} MontaJson
Converte cabeçalho (M->) e grid (aCols/aHeader) da tela em JSON,
no mesmo formato que a API recebe. Linhas deletadas são ignoradas.
@type static function
/*/
Static Function MontaJson()
    Local jPedido  := JsonObject():New()
    Local aItens   := {}
    Local jItem    := Nil
    Local nPosProd := aScan(aHeader, {|x| AllTrim(x[2]) == "C6_PRODUTO"})
    Local nPosQtd  := aScan(aHeader, {|x| AllTrim(x[2]) == "C6_QTDVEN"})
    Local nPosPrc  := aScan(aHeader, {|x| AllTrim(x[2]) == "C6_PRCVEN"})
    Local nDel     := Len(aHeader) + 1
    Local nI       := 0

    jPedido["cliente"]           := AllTrim(M->C5_CLIENTE)
    jPedido["loja"]              := AllTrim(M->C5_LOJACLI)
    jPedido["condicaoPagamento"] := AllTrim(M->C5_CONDPAG)

    For nI := 1 To Len(aCols)
        If !aCols[nI][nDel]
            jItem := JsonObject():New()
            jItem["produto"]       := AllTrim(aCols[nI][nPosProd])
            jItem["quantidade"]    := aCols[nI][nPosQtd]
            jItem["precoUnitario"] := aCols[nI][nPosPrc]
            aAdd(aItens, jItem)
        EndIf
    Next nI

    jPedido["itens"] := aItens

Return jPedido
