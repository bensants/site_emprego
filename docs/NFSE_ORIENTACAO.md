# Documentação para o TCC — Orientação de NFS-e (RF-06 e RNF-01)

> Texto de apoio pronto para incorporação ao documento do TCC. Não altera o arquivo original do TCC.

---

## 1. Requisito Funcional (RF-06)

- **RF-06 — Orientação de Emissão de NFS-e**:
  > "O sistema deve orientar o prestador sobre onde emitir NFS-e conforme seu regime tributário, redirecionando ao Emissor Nacional quando aplicável."

### Regras de Negócio Aplicadas

O campo privado `regimeTributario` do prestador aceita os valores `MEI`, `SIMPLES`, `OUTRO` e `SEM_CNPJ`:

1. **MEI e SIMPLES**: direciona o prestador para o **Emissor Nacional** (`https://www.nfse.gov.br/EmissorNacional`), informando também a disponibilidade do aplicativo **NFS-e Mobile** e a necessidade de acesso via conta **gov.br** (nível prata ou ouro) ou certificado digital.
2. **OUTRO**: direciona para a página informativa nacional (`https://www.gov.br/nfse/pt-br`), com aviso de que pode existir emissor próprio da prefeitura e recomendação de confirmação com o contador.
3. **SEM_CNPJ**: não exibe link de emissor nacional e orienta o prestador a consultar a **Prefeitura de Óbidos**, pois a emissão para pessoa física depende da legislação municipal vigente.

---

## 2. Ampliação do Requisito Não Funcional (RNF-01 — Privacidade e LGPD)

- **RNF-01 (Ampliado — Segregação de Dados Fiscais)**:
  > "Os atributos `cnpj` e `regimeTributario` do prestador são visíveis apenas ao próprio titular autenticado por meio do endpoint privado `/api/auth/me`."

### Mecanismos de Proteção Implementados

- No esquema Mongoose (`User.js`), `cnpj` e `regimeTributario` são definidos com `select: false`, impedindo retorno acidental em consultas genéricas ou relacionamentos (`populate`).
- Nos endpoints públicos de catálogo (`GET /api/prestadores` e `GET /api/prestadores/:id`), a consulta utiliza uma lista explícita de projeção (`CAMPOS_PUBLICOS`), garantindo que `cnpj` e `regimeTributario` nunca sejam expostos a terceiros.
- O CNPJ é normalizado para apenas 14 dígitos numéricos e validado quanto ao formato, sequências repetidas e dígitos verificadores antes da persistência em `PUT /api/auth/me`.

---

## 3. Caso de Teste Correspondente

### CT-NFSE-01 — Atualização de Dados Fiscais, Orientação por Regime e Proteção LGPD

| Item | Descrição |
| --- | --- |
| **Objetivo** | Verificar a validação de consistência entre `regimeTributario` e `cnpj`, a exibição correta da orientação em `/perfil/nota-fiscal` e a não exposição dos dados fiscais nas rotas públicas. |
| **Pré-condição** | Usuário autenticado com perfil de prestador. |
| **Entradas e Resultados Esperados** | 1. `PUT /api/auth/me` com `regimeTributario: "MEI"` e `cnpj: "11.222.333/0001-81"` -> HTTP `200`, `cnpj` salvo como `"11222333000181"`.<br>2. `PUT /api/auth/me` com `cnpj` inválido (ex.: `"11222333000199"`) ou `regimeTributario` fora do enum -> HTTP `400` com mensagem explicativa.<br>3. `PUT /api/auth/me` com `regimeTributario: "SEM_CNPJ"` e `cnpj` preenchido -> HTTP `400`.<br>4. `PUT /api/auth/me` sem token JWT -> HTTP `401`.<br>5. `GET /api/prestadores` e `GET /api/prestadores/:id` -> HTTP `200` sem os campos `cnpj` e `regimeTributario` no corpo JSON.<br>6. Acesso à rota protegida `/perfil/nota-fiscal` no frontend exibe o card correspondente ao regime salvo (`MEI`/`SIMPLES` -> link para `https://www.nfse.gov.br/EmissorNacional`; `OUTRO` -> link para `https://www.gov.br/nfse/pt-br`; `SEM_CNPJ` -> aviso sem link). |

---

## 4. Nota de Escopo (Limitações e Trabalho Futuro)

A funcionalidade **Orientação de NFS-e** tem caráter estritamente informativo e de redirecionamento. **A emissão, o armazenamento e o cancelamento de notas fiscais de serviço eletrônicas (NFS-e) ficam fora do escopo desta versão da plataforma**, sendo realizados diretamente nos sistemas governamentais oficiais e configurando oportunidade de evolução para trabalhos futuros.
