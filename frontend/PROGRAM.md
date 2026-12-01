# Programa do Atlas

O Atlas é um aplicativo interno de operação do loteamento. O catálogo de lotes é o primeiro fluxo com domínio em Nim. Electron e Capacitor carregam o mesmo frontend compilado pelo Vite.

```mermaid
flowchart LR
  C["LotCatalog · React"] -->|"lotes, termo, situação"| P["program.js · contrato do catálogo"]
  P -->|"dados de consulta"| N["catalog.nim · projeção e regras"]
  N -->|"índices, situações e totais"| P
  P -->|"quadras ordenadas e contagem"| C
  C -->|"seleciona identificador"| A["LotDevelopmentPage · mapa e ficha"]
  A -->|"salva alterações"| S["Armazenamento do Atlas"]
  S -->|"estado atualizado"| A
  A -->|"lotes atuais"| C
```

| Módulo | Responsabilidade |
| --- | --- |
| `src/components/lot-catalog.jsx` | Entrada da busca, filtro selecionado, expansão, foco, mensagens e navegação para a ficha. |
| `src/program.js` | Contrato entre React e Nim. Envia apenas os campos de consulta, reconecta os resultados aos lotes originais e ordena as quadras para leitura. |
| `nim/catalog.nim` | Normaliza quadra e número, resolve situações ausentes, filtra e calcula totais. Usa chamadas prefixadas em tuplas Nim com comandos raiz no estilo Sexp0. |
| `src/main.jsx` | Compõe mapa, ficha, balanço e catálogo. Mantém a gravação existente no programa Atlas e entrega o estado atualizado à interface. |

A busca aceita quadra, número e identificador combinado. `QC1-01` e `QC1-1` encontram o mesmo lote. Um número isolado pode retornar lotes de quadras distintas. Os totais abrangem o catálogo inteiro. A contagem de resultados reflete os filtros ativos. Lotes sem situação entram em **Disponível**, e situações antigas continuam visíveis e filtráveis.

O recorte B2E prioriza a consulta e a atualização na mesma superfície. A projeção local recebe dados já carregados pelo Atlas. Identidade, autorização e sincronização seguem o contrato atual do aplicativo.

- [Arquitetura de autosserviço para colaboradores · Microsoft](https://learn.microsoft.com/en-us/power-platform/architecture/reference-architectures/modernize-hr-support)
- [Backends do Nim](https://nim-lang.org/docs/backends.html)

## Compilar

Com Node.js, as dependências npm e Nim 2.2 no PATH, execute `npm run build` ou `npm run dev`. O Vite gera o módulo JavaScript a partir de Nim. O módulo gerado fica fora do Git e é incluído no frontend dos aplicativos empacotados.
