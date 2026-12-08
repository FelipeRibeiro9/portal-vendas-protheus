#Include "Protheus.ch"
#Include "TopConn.ch"
#Include "Report.ch"

/*/{Protheus.doc} PVR001
Relatório "Pedidos de Venda por Status" em TReport (ADVPL clássico).
Imprime os pedidos do período agrupados por status, com subtotal por
status e total geral. Pode ser colocado no menu do módulo Faturamento.

Perguntas (grupo PVR001 no SX1):
  MV_PAR01 - Emissão de
  MV_PAR02 - Emissão até
  MV_PAR03 - Cliente de
  MV_PAR04 - Cliente até

@type user function
@author Felipe Ribeiro
/*/
User Function PVR001()
    Local oReport := Nil
    Local cPerg   := "PVR001"

    // Usuário cancelou a tela de perguntas
    If !Pergunte(cPerg, .T.)
        Return
    EndIf

    oReport := ReportDef()
    oReport:PrintDialog()

Return

/*/{Protheus.doc} ReportDef
Define layout: uma seção com quebra por status e totalizadores.
@type static function
/*/
Static Function ReportDef()
    Local oReport  := Nil
    Local oSection := Nil
    Local oBreak   := Nil
    Local cAlias   := GetNextAlias()

    oReport := TReport():New("PVR001", "Pedidos de Venda por Status", "PVR001", ;
        {|oRep| PrintReport(oRep, cAlias)}, "Lista os pedidos de venda do período agrupados por status.")
    oReport:SetLandscape()
    oReport:SetTotalInLine(.F.)

    oSection := TRSection():New(oReport, "Pedidos", {"SC5", "SA1"})
    TRCell():New(oSection, "STATUS"    , cAlias, "Status"     , "@!"                , 12)
    TRCell():New(oSection, "C5_NUM"    , cAlias, "Pedido"     , PesqPict("SC5", "C5_NUM")    , TamSX3("C5_NUM")[1])
    TRCell():New(oSection, "C5_EMISSAO", cAlias, "Emissão"    , PesqPict("SC5", "C5_EMISSAO"), 10)
    TRCell():New(oSection, "C5_CLIENTE", cAlias, "Cliente"    , PesqPict("SC5", "C5_CLIENTE"), TamSX3("C5_CLIENTE")[1])
    TRCell():New(oSection, "C5_LOJACLI", cAlias, "Loja"       , PesqPict("SC5", "C5_LOJACLI"), TamSX3("C5_LOJACLI")[1])
    TRCell():New(oSection, "A1_NOME"   , cAlias, "Razão social", PesqPict("SA1", "A1_NOME")  , 40)
    TRCell():New(oSection, "TOTAL"     , cAlias, "Valor (R$)" , "@E 999,999,999.99" , 16)

    oBreak := TRBreak():New(oSection, oSection:Cell("STATUS"), "Subtotal do status")
    TRFunction():New(oSection:Cell("C5_NUM"), Nil, "COUNT", oBreak, "Qtd. pedidos", Nil, Nil, .F., .T.)
    TRFunction():New(oSection:Cell("TOTAL") , Nil, "SUM"  , oBreak, "Valor"       , "@E 999,999,999.99", Nil, .F., .T.)

Return oReport

/*/{Protheus.doc} PrintReport
Busca os dados com Embedded SQL e imprime.
@type static function
/*/
Static Function PrintReport(oReport, cAlias)
    Local oSection := oReport:Section(1)
    Local cDataDe  := DToS(MV_PAR01)
    Local cDataAte := DToS(MV_PAR02)

    oSection:BeginQuery()

    BeginSql Alias cAlias
        %noparser%
        SELECT CASE WHEN C5_NOTA <> ' ' THEN 'FATURADO'
                    WHEN C5_BLQ <> ' ' THEN 'BLOQUEADO'
                    WHEN C5_LIBEROK <> ' ' THEN 'LIBERADO'
                    ELSE 'ABERTO' END STATUS,
               C5_NUM, C5_EMISSAO, C5_CLIENTE, C5_LOJACLI, A1_NOME,
               SUM(C6_VALOR) TOTAL
          FROM %table:SC5% SC5
         INNER JOIN %table:SA1% SA1
            ON A1_FILIAL = %xFilial:SA1% AND A1_COD = C5_CLIENTE AND A1_LOJA = C5_LOJACLI AND SA1.%notDel%
         INNER JOIN %table:SC6% SC6
            ON C6_FILIAL = C5_FILIAL AND C6_NUM = C5_NUM AND SC6.%notDel%
         WHERE C5_FILIAL = %xFilial:SC5%
           AND C5_EMISSAO BETWEEN %exp:cDataDe% AND %exp:cDataAte%
           AND C5_CLIENTE BETWEEN %exp:MV_PAR03% AND %exp:MV_PAR04%
           AND SC5.%notDel%
         GROUP BY C5_NOTA, C5_BLQ, C5_LIBEROK, C5_NUM, C5_EMISSAO, C5_CLIENTE, C5_LOJACLI, A1_NOME
         ORDER BY STATUS, C5_EMISSAO, C5_NUM
    EndSql

    oSection:EndQuery()

    TCSetField(cAlias, "C5_EMISSAO", "D", 8, 0)
    TCSetField(cAlias, "TOTAL", "N", 16, 2)

    oSection:Print()

Return
