/**
 * Roteiro 2 — "Um Natal com Papai Noel" (layout novo, cenário da entrega)
 */
export interface Cena2 {
  n: number; t0: number; dur: number;
  titulo: string; desc: string; facetas: string[];
  fala: string; legenda: string; camera: string; som: string;
}

const C = (n: number, t0: number, dur: number, resto: Omit<Cena2, "n" | "t0" | "dur">): Cena2 => ({ n, t0, dur, ...resto });

export const CENAS2: Cena2[] = [
  C(1, 0, 6, {
    titulo: "A vila na neve",
    desc: "Plano aberto da vila: casas com telhados nevados, pinheiros, lua cheia e a casa da frente com guirlanda na porta. A câmera desce devagar até a varanda.",
    facetas: ["paleta", "cenário"],
    fala: "Toda vila tem uma porta onde o Natal começa.",
    legenda: "Quando a neve cai, a vila acende.",
    camera: "Plano geral, travelling descendente",
    som: "vento leve, sinos distantes",
  }),
  C(2, 6, 6, {
    titulo: "Ele chega pela neve",
    desc: "Papai Noel atravessa o quintal nevado carregando o saco, deixando pegadas. Botas afundam na neve e o saco balança no ombro.",
    facetas: ["pose", "frente"],
    fala: "Sacola cheia, botas molhadas, coração quentinho.",
    legenda: "O saco pesa. A alegria pesa mais.",
    camera: "Plano inteiro, travelling paralelo",
    som: "passos na neve, saco arrastando",
  }),
  C(3, 12, 6, {
    titulo: "O layout: 360°",
    desc: "Turnaround completo da folha: 3/4, perfil, costas e frente, com o mesmo volume e as mesmas cores. A câmera gira em torno dele.",
    facetas: ["turnaround", "frente", "3/4", "lado", "costas"],
    fala: "De qualquer lado, o mesmo bom velhinho.",
    legenda: "Frente • 3/4 • lado • costas.",
    camera: "Órbita em torno do personagem",
    som: "whoosh suave a cada virada",
  }),
  C(4, 18, 5, {
    titulo: "Carregando o saco",
    desc: "Pose da folha: saco apoiado no ombro, corpo inclinado para a frente, passos firmes. O saco abre a boca mostrando os presentes.",
    facetas: ["pose", "detalhes"],
    fala: "Hoje tem presente pra rua inteira.",
    legenda: "Um saco, uma vila, mil sorrisos.",
    camera: "Plano médio, leve contra-plongée",
    som: "papel de presente, sino",
  }),
  C(5, 23, 5, {
    titulo: "Acenando",
    desc: "Pose 'acenando' da folha: braço levantado, mão aberta, expressão feliz. Luzinhas do beiral respondem piscando.",
    facetas: ["pose", "expressão feliz"],
    fala: "Oi! Cheguei cedo esse ano.",
    legenda: "Olá, criançada!",
    camera: "Plano americano, fixo",
    som: "sininhos, risada",
  }),
  C(6, 28, 5, {
    titulo: "Surpresa!",
    desc: "Expressão 'surpresa' da folha: olhos arregalados, sobrancelhas altas, boca aberta. Ele pula e a neve espirra em volta.",
    facetas: ["expressão surpresa", "pose pulando"],
    fala: "Uau! Você cresceu esse ano!",
    legenda: "Uau!",
    camera: "Plano médio, câmera sobe com o pulo",
    som: "pulo + impacto fofo",
  }),
  C(7, 33, 5, {
    titulo: "A piscada",
    desc: "Expressão 'piscando' da folha, com o detalhe dos óculos redondos em close: reflexo das luzinhas nas lentes.",
    facetas: ["expressão piscando", "detalhe óculos"],
    fala: "Guardei o melhor pra você, viu?",
    legenda: "Óculos redondos, segredo guardado.",
    camera: "Close no rosto",
    som: "vinil de piscada, brilho",
  }),
  C(8, 38, 5, {
    titulo: "Triste de verdade",
    desc: "Expressão 'triste' da folha: sobrancelhas caídas, olhos baixos, boca curva para baixo. Ele se ajoelha na neve.",
    facetas: ["expressão triste", "pose ajoelhado"],
    fala: "Tem criança que pediu só um abraço.",
    legenda: "Tem pedido que não cabe em caixa.",
    camera: "Plano médio baixo, luz azulada",
    som: "piano suave",
  }),
  C(9, 43, 7, {
    titulo: "A entrega",
    desc: "A cena da folha: na porta da casa, Papai Noel entrega o presente verde ao menino de suéter vermelho. Porta iluminada, guirlanda balançando.",
    facetas: ["pose entregando", "cenário", "detalhes"],
    fala: "Feliz Natal, meu pequeno.",
    legenda: "O presente troca de mãos.",
    camera: "Plano geral lateral, luz quente da porta",
    som: "porta rangendo, sino, sinos",
  }),
  C(10, 50, 5, {
    titulo: "Pulando de alegria",
    desc: "Pose 'pulando' com os dois braços para cima; no chão, o menino pula junto. Neve cai em flocos grandes.",
    facetas: ["pose pulando", "expressão feliz"],
    fala: "Feliz Natal! Feliz Natal!",
    legenda: "Alegria que pula junto.",
    camera: "Plano aberto, câmera acompanha",
    som: "risadas, guizos",
  }),
  C(11, 55, 5.5, {
    titulo: "Placa final",
    desc: "Ele se vira de costas para o céu, aponta para a placa de madeira 'Feliz Natal' e a câmera sobe até a lua.",
    facetas: ["pose apontando", "costas", "paleta"],
    fala: "De onde eu venho, todo mundo merece um presente.",
    legenda: "Feliz Natal!",
    camera: "Plano geral, grua subindo",
    som: "treno ao longe, sinos",
  }),
];

export const DURACAO2 = CENAS2[CENAS2.length - 1].t0 + CENAS2[CENAS2.length - 1].dur;
