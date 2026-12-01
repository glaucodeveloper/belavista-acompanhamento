# Atlas editorial

O Atlas aplica diagramação de revista a uma interface de trabalho. Cada página começa com um título editorial e conduz à tarefa principal. O mapa e o calendário recebem a área de leitura dominante. Fichas, filtros e balanços ficam próximos ao conteúdo que controlam.

| Papel | Tratamento |
| --- | --- |
| Títulos | Georgia ou Noto Serif, com entrelinha justa e peso regular. |
| Texto funcional | A família sem serifa do Atlas para rótulos, formulários, menus e tabelas. |
| Dados | Algarismos tabulares em valores, totais e colunas. |
| Superfícies | Branco e cinza neutro, tinta escura, régua de 1 px e verde reservado para ações e seleção. O tema escuro preserva a hierarquia entre superfícies. |
| Controles | Cantos discretos, estado selecionado visível e contorno de foco. Ações primárias usam preenchimento. Ações secundárias usam contorno fino. |

## Diagramação

- Separe seções por réguas e espaço em branco. Reserve caixas completas para campos, menus e diálogos.
- Use títulos por conteúdo. Mantenha rótulos e contagens junto aos controles correspondentes.
- Em telas largas, preserve colunas paralelas para mapa e ficha, catálogo e balanço. Em telas estreitas, empilhe pelo fluxo de leitura e mantenha controles fáceis de tocar.
- Componha a semana da agenda em sete colunas visíveis. Use o painel do dia para a leitura detalhada dos compromissos.
- Separe ações de consulta e impressão da navegação na planta. Na planta, agrupe ampliação e redução de um lado e as vistas inicial e inteira do outro.
- Nas páginas de entidades, mantenha cadastro, consulta, filtros e exportação em áreas próprias. Posicione editar e remover junto ao registro correspondente. Separe anexos e voz do envio no assistente.
- Preserve a semântica web de links, botões, campos, tabelas e navegação. Use foco visível para teclado e título acessível para regiões e diálogos.

`src/atlas-ui.css` define a linguagem compartilhada. As folhas existentes mantêm a estrutura e o comportamento de cada tela.
