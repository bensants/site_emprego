@startuml
skinparam packageStyle rectangle
skinparam shadowing false
skinparam package {
    BackgroundColor White
    BorderColor #2C3E50
    ArrowColor #2C3E50
}

package "Camada de Apresentação (Front-end SPA - React)" as Frontend {
    package "Páginas e Módulos de Interface" as Views {
        [CatalogoServicosView]
        [PerfilPrestadorView]
        [GestaoPortfolioView]
        [AutenticacaoView]
    }
    
    package "Componentes de Interface (UI)" as Components {
        [CardsServico]
        [FiltrosCategoria]
        [FormulariosCadastrais]
        [FeedbacksVisuais]
    }
    
    package "Cliente de Comunicação HTTP" as ApiClient {
        [ServicoRequisicoes]
        [ArmazenamentoLocalToken]
    }
    
    Views ..> Components : <<import>>
    Views ..> ApiClient : <<use>>
}

package "Camada de Aplicação e Serviços (Back-end - Node.js/Express)" as Backend {
    package "Roteamento e Controladores" as Controllers {
        [RotasPublicas]
        [RotasProtegidas]
        [PrestadorController]
        [AutenticacaoController]
        [OportunidadeController]
    }
    
    package "Middlewares de Governança e Segurança" as Middlewares {
        [AutenticacaoJWT]
        [SanitizadorLGPD]
        [TratamentoExcecoes]
    }
    
    package "Regras de Negócio (Services)" as Services {
        [PrestadorService]
        [CatalogoService]
        [AvaliacaoService]
        [VisibilidadeService]
    }
    
    package "Acesso a Dados e Modelos" as DataAccess {
        [UsuarioModel]
        [PrestadorModel]
        [CategoriaModel]
        [AvaliacaoModel]
    }
    
    Controllers ..> Middlewares : <<intercept>>
    Controllers ..> Services : <<delegate>>
    Services ..> DataAccess : <<use>>
}

package "Camada de Persistência (Banco de Dados)" as Persistence {
    database "SGBD Relacional / Documentos" as DB
}

package "Serviços Externos de Comunicação" as External {
    [Protocolo Direto de Mensagens] as DirectMessage
}

' Relações de Dependência Arquitetural
ApiClient ..> Controllers : <<REST / JSON sobre HTTPS>>
DataAccess ..> DB : <<Persistência e Consultas>>
Views ..> DirectMessage : <<Disparo Externo de Contato>>
@enduml