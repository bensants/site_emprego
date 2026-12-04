@startuml
skinparam packageStyle rectangle
skinparam shadowing false
skinparam actorStyle awesome

left to right direction

actor "Prestador\n(MEI / Autônomo)" as Prestador
actor "Contratante\n(Cliente / Empresa)" as Contratante

rectangle "Plataforma Web de Serviços - Óbidos/PA" {
    
    (Consultar Catálogo de Serviços) as UC_Buscar
    (Filtrar por Categoria de Ofício) as UC_Filtrar
    (Visualizar Perfil e Contato Comercial) as UC_Visualizar
    
    (Autenticar no Sistema) as UC_Login
    (Manter Cadastro de Usuário) as UC_Cadastro
    
    (Gerenciar Portfólio de Serviços) as UC_Portfolio
    (Gerenciar Visibilidade do Perfil) as UC_Visibilidade
    (Publicar Oportunidade / Demanda) as UC_PublicarVaga
    
    ' Relações de Especialização e Inclusão
    UC_Buscar <.. UC_Filtrar : <<extend>>
    UC_Buscar ..> UC_Visualizar : <<include>>
    
    UC_Portfolio ..> UC_Login : <<include>>
    UC_Visibilidade ..> UC_Login : <<include>>
    UC_PublicarVaga ..> UC_Login : <<include>>
    
    ' Interações do Contratante
    Contratante --> UC_Cadastro
    Contratante --> UC_Login
    Contratante --> UC_Buscar
    Contratante --> UC_PublicarVaga
    
    ' Interações do Prestador
    Prestador --> UC_Cadastro
    Prestador --> UC_Login
    Prestador --> UC_Portfolio
    Prestador --> UC_Visibilidade
    Prestador --> UC_Buscar
}
@enduml