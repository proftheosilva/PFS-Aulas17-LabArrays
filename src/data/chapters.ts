export interface SubtitleCue {
  startRatio: number; // 0 to 1 within chapter
  endRatio: number;
  text: string;
}

export interface ChapterData {
  id: number;
  year: string;
  shortTitle: string;
  title: string;
  durationSec: number;
  summary: string;
  narrationText: string;
  keyTakeaways: string[];
  codeSnippet: string;
  subtitles: SubtitleCue[];
}

export const CHAPTERS: ChapterData[] = [
  {
    id: 0,
    year: '1945',
    shortTitle: 'EDVAC & RAM',
    title: '1945 — John von Neumann e a Memória RAM',
    durationSec: 15,
    summary:
      'No relatório do EDVAC, John von Neumann organizou a memória RAM como uma sequência numerada de endereços. O Array nasceu para guardar vários dados lado a lado nessa memória contígua.',
    narrationText:
      'Em 1945, John von Neumann descreveu no relatório do EDVAC a arquitetura dos computadores modernos: a memória RAM organizada como uma sequência numerada de endereços. Em vez de deixar dados espalhados, o Array nasceu para encaixar vários valores lado a lado nessa memória.',
    keyTakeaways: [
      'A RAM funciona como um corredor linear de endereços numerados (0x100, 0x101...).',
      'Variáveis soltas podem ocupar endereços distantes entre si.',
      'Um Array reserva blocos contíguos, mantendo os itens lado a lado.'
    ],
    codeSnippet: '// Endereços sequenciais na RAM:\n0x100 | 0x101 | 0x102 | 0x103',
    subtitles: [
      {
        startRatio: 0.0,
        endRatio: 0.34,
        text: '1945: No relatório do EDVAC, John von Neumann organizou a RAM em endereços numerados.'
      },
      {
        startRatio: 0.34,
        endRatio: 0.68,
        text: 'Dados soltos ficam espalhados. O Array agrupa a coleção em espaços vizinhos.'
      },
      {
        startRatio: 0.68,
        endRatio: 1.0,
        text: 'Guardar lado a lado permite localizar qualquer elemento rapidamente.'
      }
    ]
  },
  {
    id: 1,
    year: '1967 / 1972',
    shortTitle: 'BCPL, C & Índice 0',
    title: '1967 / 1972 — BCPL, Linguagem C e o Índice 0',
    durationSec: 16,
    summary:
      'O FORTRAN (1957) começava a contagem em 1, mas Martin Richards (BCPL) e Dennis Ritchie (C) adotaram o índice 0: o primeiro item está a distância 0 do início do bloco (offset). O JavaScript herdou essa convenção.',
    narrationText:
      'O FORTRAN de 1957 começava a contar em 1. Mas entre 1967 e 1972, Martin Richards no BCPL e Dennis Ritchie na linguagem C adotaram o índice zero. O motivo é matemático: o primeiro item está a distância zero do início do bloco. O JavaScript herdou essa convenção.',
    keyTakeaways: [
      'Índice representa o deslocamento (offset) a partir do endereço inicial.',
      'Primeiro item: início + 0 passos = índice [0].',
      'Segundo item: início + 1 passo = índice [1], e assim por diante.'
    ],
    codeSnippet: 'Endereço = Base + Índice (Offset)\nBase + 0 -> [0]  |  Base + 1 -> [1]',
    subtitles: [
      {
        startRatio: 0.0,
        endRatio: 0.33,
        text: 'FORTRAN (1957) contava a partir do 1. BCPL e C (1967/1972) mudaram para o 0.'
      },
      {
        startRatio: 0.33,
        endRatio: 0.7,
        text: 'O índice mede a distância (offset) até o início do bloco: o 1º item está a 0 passos!'
      },
      {
        startRatio: 0.7,
        endRatio: 1.0,
        text: 'JavaScript herdou o índice 0 diretamente dessa arquitetura.'
      }
    ]
  },
  {
    id: 2,
    year: '1995',
    shortTitle: 'Arrays Dinâmicos JS',
    title: '1995 — Arrays Dinâmicos no JavaScript',
    durationSec: 16,
    summary:
      'Diferente de C ou Java antigos (onde era preciso fixar o tamanho antes), Brendan Eich criou arrays dinâmicos no JavaScript: eles crescem e encolhem na hora com .push() e .pop().',
    narrationText:
      'Em 1995, Brendan Eich criou os arrays dinâmicos no JavaScript. Diferente de linguagens antigas como C ou Java, onde era preciso fixar o tamanho antes, no JavaScript a coleção cresce e encolhe na hora usando ponto push e ponto pop.',
    keyTakeaways: [
      'C/Java antigos exigiam declarar um tamanho fixo antecipadamente.',
      'Em JS, .push(valor) encaixa um novo item no final e expande o array.',
      '.pop() remove o último item e reduz o tamanho imediatamente.'
    ],
    codeSnippet: 'materias.push("React"); // cresce na hora\nmaterias.pop();         // encolhe na hora',
    subtitles: [
      {
        startRatio: 0.0,
        endRatio: 0.35,
        text: 'C e Java antigos exigiam tamanho fixo: se enchesse, nada mais entrava.'
      },
      {
        startRatio: 0.35,
        endRatio: 0.7,
        text: '1995: Brendan Eich criou arrays dinâmicos no JavaScript.'
      },
      {
        startRatio: 0.7,
        endRatio: 1.0,
        text: 'Com .push() e .pop(), o array cresce e encolhe na memória em tempo real.'
      }
    ]
  },
  {
    id: 3,
    year: 'Metáfora',
    shortTitle: 'Estante Numerada',
    title: 'A Metáfora da Estante Numerada: [0..N-1] e .length',
    durationSec: 16,
    summary:
      'Se uma variável comum é uma caixa isolada, um Array é uma estante com gavetas numeradas a partir do zero. Na coleção materias com 4 itens, os índices vão de [0] a [3] e .length vale 4.',
    narrationText:
      'Se uma variável comum é uma caixa, um Array é uma estante com gavetas numeradas a partir do zero. Veja o exemplo: const materias recebe HTML, CSS, JavaScript e React. O primeiro item está na gaveta zero, e a propriedade ponto length informa o total: quatro gavetas.',
    keyTakeaways: [
      'Variável comum = 1 caixa única; Array = estante com gavetas numeradas.',
      'materias[0] é "HTML" (primeiro elemento da estante).',
      'materias.length === 4 indica a quantidade total de gavetas ocupadas.'
    ],
    codeSnippet:
      'const materias = ["HTML", "CSS", "JavaScript", "React"];\nmaterias[0]      // "HTML"\nmaterias.length  // 4',
    subtitles: [
      {
        startRatio: 0.0,
        endRatio: 0.34,
        text: 'Variável comum = 1 caixa. Array = uma estante com gavetas numeradas do zero.'
      },
      {
        startRatio: 0.34,
        endRatio: 0.68,
        text: 'const materias = ["HTML", "CSS", "JavaScript", "React"];'
      },
      {
        startRatio: 0.68,
        endRatio: 1.0,
        text: 'Índices [0], [1], [2], [3] guardam os 4 itens. materias.length === 4.'
      }
    ]
  },
  {
    id: 4,
    year: 'Regra de Ouro',
    shortTitle: 'length - 1 & undefined',
    title: 'Último Índice (length - 1) e o Mistério do undefined',
    durationSec: 16,
    summary:
      'Mostrar visualmente que o último índice é sempre length - 1 evita metade dos bugs de iniciantes! Como a contagem começa em 0, materias[4] não existe e retorna undefined.',
    narrationText:
      'Como as gavetas começam no zero, o último índice é sempre length menos um. Em quatro matérias, a última gaveta é a três, onde está React. Se você tentar acessar o índice quatro, essa gaveta não existe na estante, e o JavaScript responde undefined. Dominar isso evita metade dos bugs!',
    keyTakeaways: [
      'Último elemento válido: materias[materias.length - 1] -> índice [3] ("React").',
      'Índice [4] está além do limite da estante e não possui dado alocado.',
      'Acessar um índice inexistente retorna undefined, evitando confusões.'
    ],
    codeSnippet:
      'materias[materias.length - 1] // "React" (índice 3)\nmaterias[4]                   // undefined (não existe)',
    subtitles: [
      {
        startRatio: 0.0,
        endRatio: 0.35,
        text: 'Com 4 itens, os índices válidos vão de 0 até 3 (sempre length - 1).'
      },
      {
        startRatio: 0.35,
        endRatio: 0.7,
        text: 'Último item: materias[length - 1] aponta para o índice [3] -> "React".'
      },
      {
        startRatio: 0.7,
        endRatio: 1.0,
        text: 'Índice [4] não existe na estante! Resultado: undefined.'
      }
    ]
  }
];
