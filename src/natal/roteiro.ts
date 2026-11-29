// Roteiro e storyboard de "Um Natal com Papai Noel".
// Cada cena tem: tempo, o que acontece, quais faceta(s) da ficha ela usa,
// e o texto de narração/legenda. O tempo total é a soma das durações.

export type Faceta =
  | "turnaround" | "expressão" | "pose" | "detalhe" | "paleta";

export type Cena = {
  n: number;
  t0: number;
  dur: number;
  titulo: string;
  desc: string;
  facetas: Faceta[];
  fala: string;
  legenda: string;
  camera: string;
  som: string;
};

export const CENAS: Cena[] = [
  {
    n: 1, t0: 0, dur: 4.5,
    titulo: "A vila adormecida",
    desc: "Céu estrelado sobre a vila, casas com janelas acesas e neve caindo devagar. O sino da igreja marca a hora.",
    facetas: ["turnaround"],
    fala: "Toda véspera de Natal, quando a vila dorme…",
    legenda: "Quando a vila dorme…",
    camera: "Plano aberto, travelling lento para a direita",
    som: "trilha suave, sinos",
  },
  {
    n: 2, t0: 4.5, dur: 4.5,
    titulo: "O pulo da chaminé",
    desc: "Papai Noel pula da chaminé, gira 360° no ar (turnaround de frente → 3/4 → costas) e aterrissa com a pose 'Feliz e animado'.",
    facetas: ["turnaround", "pose"],
    fala: "…um trenó risca o céu — e o Papai Noel desce pela chaminé!",
    legenda: "Ele desce pela chaminé!",
    camera: "Plano aberto, câmera sobe levemente",
    som: "whoosh + impacto",
  },
  {
    n: 3, t0: 9, dur: 5.5,
    titulo: "Carregando o saco",
    desc: "Ele ajeita o saco de presentes nas costas, sobe as escadas e larga o saco no telhado, com um sorriso fechado.",
    facetas: ["pose", "expressão"],
    fala: "O saco pesa, mas a alegria pesa mais.",
    legenda: "O saco pesa, mas a alegria pesa mais.",
    camera: "Plano médio, acompanha o movimento",
    som: "passos na neve, saco",
  },
  {
    n: 4, t0: 14.5, dur: 5,
    titulo: "Aprovando o presente",
    desc: "Ele abre o saco, tira um presente azul, examina com olhar de quem aprova e dá o joinha.",
    facetas: ["pose", "expressão"],
    fala: "Muitos presentes… mas só um faz o coração bater mais forte.",
    legenda: "Aprovado!",
    camera: "Plano fechado, câmera empurra um pouco",
    som: "pop + ding",
  },
  {
    n: 5, t0: 19.5, dur: 4.5,
    titulo: "Opa!",
    desc: "Uma torrada cai da chaminé, ele se assusta com a expressão 'Opa!', pisca e dá um pulinho.",
    facetas: ["expressão"],
    fala: "— Opa! Alguém está acordado?",
    legenda: "Opa!",
    camera: "Plano médio, tremida de impacto",
    som: "pop + surpresa",
  },
  {
    n: 6, t0: 24, dur: 5,
    titulo: "A piscada",
    desc: "Ele pega a lista, dá uma piscada cúmplice (expressão 'Piscando') e coloca o presente na meia da lareira.",
    facetas: ["expressão", "detalhe"],
    fala: "Shhh… o presente vai na meia da criança certa.",
    legenda: "Shhh… presente entregue.",
    camera: "Plano fechado no rosto e depois nas mãos",
    som: "clique, sinos",
  },
  {
    n: 7, t0: 29, dur: 5,
    titulo: "Triste? Só um instante",
    desc: "Ele olha o saquinho de uma criança que pediu um casaco, suspira com a expressão 'Triste'… e conclui que esse desejo já está no seu próprio saco.",
    facetas: ["expressão"],
    fala: "Toda lista tem um desejo que não é um brinquedo.",
    legenda: "Desejos de verdade…",
    camera: "Plano fechado, olhar baixa",
    som: "trilha mais baixa, ding",
  },
  {
    n: 8, t0: 34, dur: 5,
    titulo: "Bravo de mentirinha",
    desc: "O gato derruba um enfeite e o Noel finge bravura (expressão 'Bravo', sobrancelhas tortas) por dois segundos… e ri.",
    facetas: ["expressão"],
    fala: "— O gato derrubou o que? Bravo com gato não dura dois segundos.",
    legenda: "Bravo? Uns 2 segundos.",
    camera: "Plano médio, corte seco no rosto",
    som: "pop, impacto",
  },
  {
    n: 9, t0: 39, dur: 5.5,
    titulo: "Rindo à toa",
    desc: "Gargalhada com a expressão 'Rindo' (olhos fechados de alegria), corpo balança e a touca cai para o lado.",
    facetas: ["expressão", "detalhe"],
    fala: "Mas o que cabe na meia é carinho — e disso o saco está cheio.",
    legenda: "E disso o saco está cheio!",
    camera: "Plano fechado, câmera leve para trás",
    som: "laugh (efeito pop duplo)",
  },
  {
    n: 10, t0: 44.5, dur: 4.5,
    titulo: "A esquina do telhado",
    desc: "Ele caminha de perfil (turnaround de lado), sumindo na neve, enquanto a câmera mostra os detalhes: óculos, cinto e luvas com o brilho dourado.",
    facetas: ["turnaround", "detalhe", "paleta"],
    fala: "Óculos, cinto e luva: o uniforme do bom velhinho.",
    legenda: "O uniforme do bom velinho.",
    camera: "Plano lateral, travelling com ele",
    som: "passos, whoosh",
  },
  {
    n: 11, t0: 49, dur: 5.5,
    titulo: "A volta ao céu",
    desc: "O trenó parte do telhado, cruza o céu na diagonal com as duas renas, e o céu se enche de estrelas douradas.",
    facetas: ["pose", "turnaround"],
    fala: "O trenó acende, a vila brilha… e o Natal começa.",
    legenda: "O Natal começa agora.",
    camera: "Plano aberto, câmera acompanha a subida",
    som: "subida + whoosh",
  },
  {
    n: 12, t0: 54.5, dur: 6,
    titulo: "Mensagem final",
    desc: "Placa de madeira com o nome do destinatário, Papai Noel grande acenando à frente do pinheiro, neve caindo. Fechamento.",
    facetas: ["pose", "paleta", "detalhe"],
    fala: "De onde eu venho, todo mundo merece um presente. Feliz Natal!",
    legenda: "Feliz Natal!",
    camera: "Plano fixo, neve caindo",
    som: "trilha sobe, sinos",
  },
];

export const DURACAO = CENAS.reduce((a, c) => a + c.dur, 0);

export const MENSAGENS = {
  titulo: "Um Natal com Papai Noel",
  subtitulo: "Animação em cartoon 3D · ficha de personagem animada",
  hora: "00:23 · véspera de Natal",
};
