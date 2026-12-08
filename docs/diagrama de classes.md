@startuml
skinparam classAttributeIconSize 0
skinparam shadowing false
skinparam class {
    BackgroundColor White
    ArrowColor #2C3E50
    BorderColor #2C3E50
}

enum TipoUsuario {
    PRESTADOR
    CONTRATANTE
    ADMINISTRADOR
}

enum StatusDemanda {
    ABERTA
    EM_ANDAMENTO
    CONCLUIDA
    CANCELADA
}

abstract class Usuario {
    - id: UUID
    - email: String
    - senhaHash: String
    - salt: String
    - tipo: TipoUsuario
    - dataCadastro: DateTime
    - ativo: Boolean
    + autenticar(senha: String): Boolean
    + atualizarCredenciais(novaSenha: String): Void
}

class Prestador {
    - nomeComercial: String
    - registroMEI: String
    - cpfParticular: String
    - telefoneComercial: String
    - biografia: String
    - enderecoBairro: String
    - statusVisibilidade: Boolean
    - mediaAvaliacoes: Float
    + alternarVisibilidade(): Boolean
    + atualizarPerfil(dados: Object): Void
    + adicionarItemPortfolio(item: ServicoPortfolio): Void
}

class Contratante {
    - nomeCompleto: String
    - telefoneContato: String
    - documentoIdentificador: String
    - enderecoBairro: String
    + publicarDemanda(demanda: Oportunidade): Void
    + avaliarServico(prestadorId: UUID, nota: Int, relato: String): Avaliacao
}

class Categoria {
    - id: Integer
    - cnaeReferencia: String
    - denominacao: String
    - descricao: String
    - iconeSlug: String
    + listarPrestadoresAtivos(): List<Prestador>
}

class ServicoPortfolio {
    - id: UUID
    - titulo: String
    - descricaoDetalhada: String
    - precoBaseEstimado: Decimal
    - urlImagemDemonstrativa: String
    - dataPublicacao: DateTime
    + editarItem(novoConteudo: Object): Void
    + removerItem(): Void
}

class Oportunidade {
    - id: UUID
    - tituloDemanda: String
    - descricaoNecessidade: String
    - orcamentoPrevisto: Decimal
    - dataLimiteAtendimento: DateTime
    - status: StatusDemanda
    - dataCriacao: DateTime
    + encerrarOportunidade(): Void
    + atualizarStatus(novoStatus: StatusDemanda): Void
}

class Avaliacao {
    - id: UUID
    - pontuacao: Integer
    - comentarioPublico: String
    - dataRegistro: DateTime
    + validarNota(): Boolean
}

' Relacionamentos e Herança
Usuario <|-- Prestador
Usuario <|-- Contratante

Prestador "1" *-- "0..*" ServicoPortfolio : mantem
Prestador "1..*" -- "1..*" Categoria : atua em >
Oportunidade "0..*" -- "1" Categoria : vinculada a >

Contratante "1" -- "0..*" Oportunidade : publica >
Contratante "1" -- "0..*" Avaliacao : registra >
Prestador "1" -- "0..*" Avaliacao : recebe >
@enduml