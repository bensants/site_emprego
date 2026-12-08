@startuml
skinparam linetype ortho
skinparam shadowing false
skinparam roundcorner 5
skinparam entity {
    BackgroundColor White
    BorderColor #2C3E50
    ArrowColor #2C3E50
}

entity "TB_USUARIO" as TB_USUARIO {
    * id_usuario : UUID <<PK>>
    --
    * email : VARCHAR(120) <<UNIQUE>>
    * senha_hash : VARCHAR(255)
    * salt : VARCHAR(64)
    * tipo_usuario : ENUM('PRESTADOR', 'CONTRATANTE', 'ADMIN')
    * data_cadastro : TIMESTAMP
    * ativo : BOOLEAN
}

entity "TB_PRESTADOR" as TB_PRESTADOR {
    * id_usuario : UUID <<PK, FK>>
    --
    * nome_comercial : VARCHAR(100)
    registro_mei : VARCHAR(20)
    cpf_particular : VARCHAR(14) <<UNIQUE>>
    * telefone_comercial : VARCHAR(20)
    biografia : TEXT
    endereco_bairro : VARCHAR(60)
    * status_visibilidade : BOOLEAN
    media_avaliacoes : NUMERIC(3,2)
}

entity "TB_CONTRATANTE" as TB_CONTRATANTE {
    * id_usuario : UUID <<PK, FK>>
    --
    * nome_completo : VARCHAR(100)
    * telefone_contato : VARCHAR(20)
    documento_identificador : VARCHAR(20)
    endereco_bairro : VARCHAR(60)
}

entity "TB_CATEGORIA" as TB_CATEGORIA {
    * id_categoria : INT <<AUTO_INCREMENT, PK>>
    --
    * cnae_referencia : VARCHAR(15)
    * denominacao : VARCHAR(80)
    descricao : TEXT
    icone_slug : VARCHAR(40)
}

entity "TB_PRESTADOR_CATEGORIA" as TB_PRESTADOR_CATEGORIA {
    * id_usuario : UUID <<PK, FK>>
    * id_categoria : INT <<PK, FK>>
}

entity "TB_SERVICO_PORTFOLIO" as TB_SERVICO_PORTFOLIO {
    * id_servico : UUID <<PK>>
    --
    * id_prestador : UUID <<FK>>
    * titulo : VARCHAR(100)
    descricao_detalhada : TEXT
    preco_base_estimado : NUMERIC(10,2)
    url_imagem : VARCHAR(255)
    * data_publicacao : TIMESTAMP
}

entity "TB_OPORTUNIDADE" as TB_OPORTUNIDADE {
    * id_oportunidade : UUID <<PK>>
    --
    * id_contratante : UUID <<FK>>
    * id_categoria : INT <<FK>>
    * titulo_demanda : VARCHAR(120)
    * descricao_necessidade : TEXT
    orcamento_previsto : NUMERIC(10,2)
    data_limite : DATE
    * status : ENUM('ABERTA', 'EM_ANDAMENTO', 'CONCLUIDA', 'CANCELADA')
    * data_criacao : TIMESTAMP
}

entity "TB_AVALIACAO" as TB_AVALIACAO {
    * id_avaliacao : UUID <<PK>>
    --
    * id_contratante : UUID <<FK>>
    * id_prestador : UUID <<FK>>
    * pontuacao : SMALLINT
    comentario_publico : TEXT
    * data_registro : TIMESTAMP
}

' Relacionamentos e Cardinalidades
TB_USUARIO ||--o| TB_PRESTADOR : "especializa-se em"
TB_USUARIO ||--o| TB_CONTRATANTE : "especializa-se em"

TB_PRESTADOR ||--o{ TB_PRESTADOR_CATEGORIA : "possui"
TB_CATEGORIA ||--o{ TB_PRESTADOR_CATEGORIA : "compoe"

TB_PRESTADOR ||--o{ TB_SERVICO_PORTFOLIO : "divulga"
TB_CONTRATANTE ||--o{ TB_OPORTUNIDADE : "registra"
TB_CATEGORIA ||--o{ TB_OPORTUNIDADE : "classifica"

TB_CONTRATANTE ||--o{ TB_AVALIACAO : "emite"
TB_PRESTADOR ||--o{ TB_AVALIACAO : "recebe"
@enduml