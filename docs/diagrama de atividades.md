@startuml
skinparam shadowing false
skinparam packageStyle rectangle
skinparam ConditionEndStyle hline

|Contratante|
start
:Acessa o catálogo público da plataforma;

|Plataforma Web (Front-end / API)|
:Processa requisição e recupera categorias locais ativas;
:Renderiza vitrine de ofícios (Mobile-First);

|Contratante|
:Seleciona categoria de ofício desejada;
note right
  Ex: Reformas, Refrigeração,
  Estética, Fretes, Informática
end note

|Plataforma Web (Front-end / API)|
:Aplica filtros indexados no banco de dados;
:Filtra apenas perfis com status de visibilidade ativo (LGPD);
:Retorna lista de prestadores correspondentes;

|Contratante|
:Analisa os resultados e seleciona o perfil profissional;

|Plataforma Web (Front-end / API)|
:Exibe página pública do prestador;
note left
  Apresenta portfólio, descrição e
  botão de contato, ocultando
  dados civis sensíveis (CPF/residência)
end note

|Contratante|
:Aciona o botão de contato comercial direto;

|Plataforma Web (Front-end / API)|
:Registra métrica de interação na API;
:Redireciona para o aplicativo de mensagens;

|Prestador (MEI / Autônomo)|
:Recebe a notificação de contato com a demanda;
:Inicia negociação direta de orçamento e prazo;

if (Acordo de prestação celebrado?) then (sim)
  :Realiza a execução do serviço acordado;
  |Contratante|
  :Registra avaliação e recomendação do serviço;
  |Plataforma Web (Front-end / API)|
  :Persiste a nota no perfil público do profissional;
else (não)
  |Prestador (MEI / Autônomo)|
  :Finaliza o atendimento sem fechamento;
endif

|Contratante|
stop
@enduml