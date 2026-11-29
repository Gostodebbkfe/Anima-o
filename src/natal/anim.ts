// Linha do tempo da animação (1080x1920, 30 fps). Cada cena é uma função pura de t.
// Este arquivo é desenhado tanto pelo Remotion (navegador) quanto pelo preview em Node.
import { C2D, P2, TAU, rad, clamp, lerp, ss, sss, ruido, hash, elipse, suave, pintado, traco, alpha, brilho, estrela, shade, easeOut, easeOutBack } from "./engine/util";
import { camera, ceuNoite, cidade, neve, telhado, chamine, arvoreGrande, textoForte, noel, sombraChao, luzinhas, LARG, ALT } from "./engine/cena";
import { COR, presentinho, pinheiro, pontosNoel, desenharLuva } from "./engine/santa";
import { CENAS } from "./roteiro";

export const DUR = CENAS[CENAS.length - 1].t0 + CENAS[CENAS.length - 1].dur;

const fundo = (ctx: C2D) => {
  const g = ctx.createLinearGradient(0, 0, 0, ALT);
  g.addColorStop(0, "#070d26");
  g.addColorStop(1, "#1b3560");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, LARG, ALT);
};

// pisca-pisca decorativo (fio de luzes) desenhado como caminho solto
function fioLuzes(ctx: C2D, pts: P2[], t: number, n = 18) {
  ctx.strokeStyle = alpha("#0f1a30", 0.85); ctx.lineWidth = 4;
  suave(ctx, pts, false); ctx.stroke();
  const cores = ["#ffd86b", "#ff7b6b", "#7fd8ff", "#8cf0a8"];
  for (let i = 1; i < n; i++) {
    const idx = Math.floor((i / n) * (pts.length - 1));
    const f = (i / n) * (pts.length - 1) - idx;
    const a = pts[idx], b = pts[Math.min(pts.length - 1, idx + 1)];
    const x = lerp(a[0], b[0], f), y = lerp(a[1], b[1], f) + 12;
    const c = cores[i % 4];
    const pisca = 0.55 + 0.45 * Math.sin(t * 3.4 + i * 1.7);
    ctx.strokeStyle = alpha(c, 0.9); ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(x, y - 9); ctx.lineTo(x, y); ctx.stroke();
    elipse(ctx, x, y + 5, 8, 11, c);
    brilho(ctx, x, y + 5, 34, c, 0.35 * pisca);
  }
}

/** céu da vila: lua pequena + estrelas + colinas (para fundos noturnos) */
function ceuSimples(ctx: C2D, t: number, luaY = 260) {
  const g = ctx.createLinearGradient(0, 0, 0, ALT);
  g.addColorStop(0, "#060b20");
  g.addColorStop(0.5, "#101f45");
  g.addColorStop(1, "#26456f");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, LARG, ALT);
  for (let i = 0; i < 120; i++) {
    const x = hash(i * 3.7) * LARG;
    const y = hash(i * 9.1) * 1150;
    const pisca = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.4 + i * 2.1), 2);
    ctx.fillStyle = alpha("#ffffff", pisca * 0.75);
    ctx.beginPath(); ctx.arc(x, y, 1 + hash(i + 5) * 2, 0, TAU); ctx.fill();
  }
  const lx = 800, ly = luaY;
  brilho(ctx, lx, ly, 180, "#cfe4ff", 0.25);
  elipse(ctx, lx, ly, 76, 76, "#f2f6ff");
  elipse(ctx, lx - 20, ly - 12, 13, 12, alpha("#d8e3f5", 0.65));
  elipse(ctx, lx + 24, ly + 18, 9, 8, alpha("#d8e3f5", 0.6));
}

// =============================================================== 1 · vila adormecida
function cena1(ctx: C2D, t: number) {
  const u = t / CENAS[0].dur;
  camera(ctx, lerp(1.02, 1.12, easeOut(u)), lerp(540, 600, u), 1080, () => {
    // céu próprio (mais largo e estrelado)
    const g = ctx.createLinearGradient(0, -400, 0, ALT);
    g.addColorStop(0, "#050a1c");
    g.addColorStop(0.45, "#0f1f45");
    g.addColorStop(0.8, "#274a78");
    g.addColorStop(1, "#5a8bb4");
    ctx.fillStyle = g;
    ctx.fillRect(-400, -500, LARG + 800, ALT + 900);
    for (let i = 0; i < 170; i++) {
      const x = hash(i * 3.3) * (LARG + 700) - 350;
      const y = hash(i * 8.1) * 1320 - 300;
      const pisca = 0.3 + 0.7 * Math.pow(0.5 + 0.5 * Math.sin(t * 1.9 + i * 2.7), 2);
      ctx.fillStyle = alpha("#ffffff", pisca * 0.85);
      ctx.beginPath(); ctx.arc(x, y, 1.2 + hash(i + 4) * 2.6, 0, TAU); ctx.fill();
      if (i % 13 === 0) estrela(ctx, x, y, 10 + hash(i) * 10, alpha("#fff6d8", pisca * 0.85));
    }
    // lua com halo
    const lx = 800, ly = 250;
    brilho(ctx, lx, ly, 330, "#cfe4ff", 0.32);
    elipse(ctx, lx, ly, 120, 120, "#f4f8ff");
    elipse(ctx, lx - 34, ly - 22, 20, 18, alpha("#d8e3f5", 0.7));
    elipse(ctx, lx + 38, ly + 30, 14, 12, alpha("#d8e3f5", 0.6));
    elipse(ctx, lx + 12, ly - 50, 10, 9, alpha("#d8e3f5", 0.5));

    // vila distante (silhuetas com janelas acesas)
    const vilaY = 1300;
    for (let i = 0; i < 8; i++) {
      const hx = 30 + i * 148 + (hash(i) - 0.5) * 26;
      const hh = 108 + hash(i + 7) * 110;
      const hw = 118 + hash(i + 3) * 46;
      // corpo da casa
      const casa: P2[] = [[hx - hw / 2, vilaY - hh], [hx + hw / 2, vilaY - hh], [hx + hw / 2, vilaY + 26], [hx - hw / 2, vilaY + 26]];
      pintado(ctx, casa, "#1a2847", "#0b1425", [-0.45, -0.9]);
      suave(ctx, casa, true);
      ctx.strokeStyle = "#070d18"; ctx.lineWidth = 4; ctx.stroke();
      // telhado: duas águas com neve
      const topo = vilaY - hh;
      const tel: P2[] = [[hx - hw / 2 - 16, topo + 10], [hx, topo - 52], [hx + hw / 2 + 16, topo + 10]];
      pintado(ctx, tel, "#e9f1fd", "#bccde2", [0, -1]);
      suave(ctx, tel, true);
      ctx.strokeStyle = alpha("#93a9c4", 0.9); ctx.lineWidth = 4; ctx.stroke();
      // beiral escuro
      traco(ctx, [[hx - hw / 2 - 18, topo + 12], [hx, topo + 10], [hx + hw / 2 + 18, topo + 12]], 8, "#0d1728");
      // chaminé em algumas casas
      if (i % 2 === 0) {
        const chx = hx + hw * 0.26;
        const ch: P2[] = [[chx - 13, topo - 30], [chx + 13, topo - 30], [chx + 13, topo + 6], [chx - 13, topo + 6]];
        pintado(ctx, ch, "#7d3327", "#4d1d15", [-0.4, -0.9]);
        suave(ctx, ch, true);
        ctx.strokeStyle = "#2f100c"; ctx.lineWidth = 3; ctx.stroke();
        elipse(ctx, chx, topo - 32, 15, 6, "#f2f7ff");
      }
      // janelas acesas (2 fileiras)
      for (let j = 0; j < 2; j++) {
        for (let k = 0; k < 2; k++) {
          if (hash(i * 7 + j * 3 + k) < 0.28) continue;
          const wx = hx - hw / 2 + 22 + k * (hw * 0.48);
          const wy = topo + 26 + j * 46;
          const pisca = 0.68 + 0.32 * Math.sin(t * 1.8 + i + j * 2 + k);
          ctx.fillStyle = alpha("#ffd98a", 0.9 * pisca);
          ctx.fillRect(wx, wy, 20, 26);
          ctx.fillStyle = alpha("#8a5a20", 0.5);
          ctx.fillRect(wx + 9, wy, 2, 26);
          brilho(ctx, wx + 10, wy + 13, 42, "#ffcf70", 0.3 * pisca);
        }
      }
    }
    // torre da igreja + sino balançando
    const bx = 175, by = 1330;
    const torre: P2[] = [[bx - 78, by], [bx + 78, by], [bx + 78, by - 300], [bx - 78, by - 300]];
    pintado(ctx, torre, "#1d2c4c", "#0e192e", [-0.5, -0.9]);
    suave(ctx, torre, true);
    ctx.strokeStyle = "#070d18"; ctx.lineWidth = 5; ctx.stroke();
    const cunha: P2[] = [[bx - 104, by - 300], [bx, by - 496], [bx + 104, by - 300]];
    pintado(ctx, cunha, "#e9f1fd", "#bccde2", [0, -1]);
    suave(ctx, cunha, true);
    ctx.strokeStyle = "#93a9c4"; ctx.lineWidth = 5; ctx.stroke();
    ctx.save();
    ctx.translate(bx, by - 268);
    ctx.rotate(rad(Math.sin(t * 2.4) * 8));
    const sino: P2[] = [[-30, 48], [-22, -18], [22, -18], [30, 48], [0, 60]];
    pintado(ctx, sino, "#f0c260", "#a97c1d", [-0.4, -0.9]);
    suave(ctx, sino, true);
    ctx.strokeStyle = "#6b4a10"; ctx.lineWidth = 4; ctx.stroke();
    elipse(ctx, 0, 52, 8, 8, "#8d6416");
    ctx.restore();
    elipse(ctx, bx, by - 310, 13, 13, "#8d6416");

    // colinas de neve em 3 camadas
    for (const [yy, col, col2, off, amp] of [[1330, "#c9d9ee", "#a3b9d4", 0, 30], [1450, "#e4eefc", "#c2d2e6", 170, 26], [1600, "#f7fbff", "#d6e2f2", 320, 20]] as [number, string, string, number, number][]) {
      const hill: P2[] = [];
      for (let i = 0; i <= 14; i++) hill.push([-350 + i * 130 + off, yy + Math.sin(i * 0.85 + off * 0.01) * amp]);
      hill.push([LARG + 400, ALT + 500], [-400, ALT + 500]);
      pintado(ctx, hill, col, col2, [0, -1]);
      suave(ctx, hill, true);
      ctx.strokeStyle = alpha("#8ea6c2", 0.55); ctx.lineWidth = 4; ctx.stroke();
    }
    // pinheiros nevados
    const pinhos: [number, number, number][] = [[72, 1560, 300], [960, 1600, 360], [860, 1500, 230], [330, 1470, 170], [1080, 1520, 200]];
    for (const [ax, ay, as] of pinhos) {
      const tri: P2[] = [[ax - as * 0.44, ay], [ax + as * 0.44, ay], [ax, ay - as]];
      pintado(ctx, tri, "#1d6a4a", "#0f3f2c", [-0.5, -0.9]);
      suave(ctx, tri, true);
      ctx.strokeStyle = "#0a2b1e"; ctx.lineWidth = 4; ctx.stroke();
      // neve nos galhos
      for (let k = 0; k < 3; k++) {
        const ty2 = ay - (k / 3) * as;
        const ww = as * 0.44 * (1 - (k / 3) * 0.85);
        const sno: P2[] = [[ax - ww, ty2], [ax, ty2 - as * 0.16], [ax + ww, ty2], [ax + ww * 0.6, ty2 + 5], [ax, ty2 - 2], [ax - ww * 0.6, ty2 + 5]];
        pintado(ctx, sno, "#ffffff", "#dbe6f5", [0, -1]);
        suave(ctx, sno, true);
        ctx.strokeStyle = alpha("#a7b8ce", 0.7); ctx.lineWidth = 3; ctx.stroke();
      }
    }
    neve(ctx, t, 55, 1, 1);
  });
}

// =============================================================== 2 · pulo da chaminé
function cena2(ctx: C2D, t: number) {
  const tt = t - CENAS[1].t0;
  const u = tt / CENAS[1].dur;
  const p = clamp(tt / 2.9);
  const arco = Math.sin(p * Math.PI) * 0.62;
  const giro = ss(0.2, 0.92, p);
  camera(ctx, lerp(1.0, 1.08, easeOut(u)), 540, 950 - arco * 190, () => {
    ceuSimples(ctx, t, 300);
    // telhado grande em primeiro plano
    telhado(ctx, t, 1360);
    chamine(ctx, 700, 1400, 250, 360);
    neve(ctx, t, 60, 1, 2);
    const chaoY = 1470;
    const x = 556;
    const vista = giro < 0.3 ? "frente" : giro < 0.62 ? "3q" : "costas";
    sombraChao(ctx, x, chaoY + 6, 220 * (1 - arco * 0.4), 26);
    ctx.save();
    ctx.translate(x, chaoY);
    const esc = 1 + arco * 0.05;
    ctx.scale(esc, esc);
    noel(ctx, 0, 0, 940, {
      t, vista, expr: "feliz", pulo: arco * 0.5,
      bracoE: lerp(34, 96, arco), bracoD: lerp(40, 104, arco), anteE: lerp(6, -12, arco), anteD: lerp(8, -14, arco),
      abreE: arco, abreD: arco, perfil: vista === "3q" ? 0.45 : 0, ladoTouca: 1,
      boca: fala(t, CENAS[1].t0 + 2.2, CENAS[1].t0 + 4.1),
      inclina: Math.sin(p * Math.PI * 2) * 4,
    });
    ctx.restore();
    // poeira de neve no pulo
    if (arco > 0.12) {
      for (let i = 0; i < 8; i++) {
        const a = rad(i * 45 + 10);
        const d = arco * 420;
        elipse(ctx, x + Math.cos(a) * d, chaoY + 10 + Math.sin(a) * d * 0.2, 10 + arco * 8, 7, alpha("#ffffff", 0.7));
      }
    }
    if (tt > 3.6) {
      const k = tt - 3.6;
      for (let i = 0; i < 12; i++) {
        const a = rad(i * 30 + 12);
        const d = 90 + k * 260;
        estrela(ctx, x + Math.cos(a) * d, chaoY + Math.sin(a) * d * 0.28, 18 * Math.max(0, 1 - k * 0.8), alpha("#ffe9a8", Math.max(0, 1 - k * 0.8)));
      }
    }
    brilho(ctx, 700, 1070, 190, "#ffe6a8", 0.2);
    for (let i = 0; i < 4; i++) {
      const p2 = ((t * 0.5 + i * 0.25) % 1);
      brilho(ctx, 720 + Math.sin(i + t * 2) * 18, 1050 - p2 * 280, 60 + p2 * 70, "#cdd9ef", 0.24 * (1 - p2));
    }
  });
  textoForte(ctx, "PAPAI NOEL", LARG / 2, 180, 92, "#fff6da", "#3d2521", 0.2);
  textoForte(ctx, "chegou!", LARG / 2, 270, 58, "#ffd86b", "#3d2521", 0.22);
}

// =============================================================== 3 · carregando o saco
function cena3(ctx: C2D, t: number) {
  const tt = t - CENAS[2].t0;
  const u = tt / CENAS[2].dur;
  camera(ctx, lerp(1.08, 1.2, easeOut(u)), lerp(520, 600, u), 1030, () => {
    ceuSimples(ctx, t, 250);
    telhado(ctx, t, 1560);
    neve(ctx, t, 55, 1, 3);
    const chaoY = 1620;
    const andando = ss(0.3, 3.6, tt);
    const x = lerp(330, 690, andando);
    sombraChao(ctx, x, chaoY, 230, 30);
    const passa = andando > 0.02 && andando < 0.98 ? 1 : 0;
    noel(ctx, x, chaoY, 900, {
      t, expr: "feliz", saco: 1, seguraSaco: true,
      bracoE: 34, anteE: 46,
      passo: Math.sin(tt * 7.2) * 0.9 * passa,
      pulo: passa ? Math.abs(Math.sin(tt * 7.2)) * 0.022 : 0,
      bracoD: 24 + Math.sin(tt * 7.2) * 8, respira: Math.sin(tt * 2) * 0.5,
      inclina: passa ? 5 : 0, boca: fala(t, CENAS[2].t0 + 0.7, CENAS[2].t0 + 3.2),
    });
    // pegadas na neve fofa (marcas escuras logo abaixo do pé)
    for (let i = 0; i < 8; i++) {
      const px = 336 + i * 46;
      if (px > x - 70) break;
      elipse(ctx, px, chaoY + 2, 26, 8, alpha("#a9bdd6", 0.75));
      elipse(ctx, px + 22, chaoY + 14, 26, 8, alpha("#a9bdd6", 0.55));
    }
  });
  textoForte(ctx, "Ho ho ho!", LARG / 2, 190, 104, "#ffd86b", "#3d2521", 0.22);
}

// =============================================================== 4 · aprovando o presente
function cena4(ctx: C2D, t: number) {
  const tt = t - CENAS[3].t0;
  const u = tt / CENAS[3].dur;
  camera(ctx, lerp(1.0, 1.1, easeOut(u)), 540, 980, () => {
    ceuSimples(ctx, t, 230);
    telhado(ctx, t, 1900);
    neve(ctx, t, 45, 1.1, 4);
    const chaoY = 1830;
    sombraChao(ctx, 540, chaoY, 240, 30);
    const soca = ss(2.3, 2.7, tt);
    const bracoE = lerp(36, 30, soca), anteE = lerp(8, 16, soca);
    const noelOpts = {
      t, expr: "feliz" as const,
      bracoD: 26 + soca * 52, anteD: 70 + soca * 34, polegar: soca,
      bracoE, anteE, olhar: 0.5, headTilt: -3, boca: fala(t, CENAS[3].t0 + 0.6, CENAS[3].t0 + 2.1),
    };
    noel(ctx, 540, chaoY, 900, noelOpts);
    // presente segurado na mão esquerda
    const p = pontosNoel(540, chaoY, 900, noelOpts);
    const gx = p.maoE.luva[0] + 12, gy = p.maoE.luva[1] + 44;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(-0.16 + Math.sin(tt * 2.2) * 0.06);
    presentinho(ctx, 0, 0, 72, 6, 0, "#3a6fd1");
    ctx.restore();
    if (soca > 0.15) {
      const jx = p.maoD.luva[0], jy = p.maoD.luva[1];
      brilho(ctx, jx, jy, 130, "#ffe08a", 0.5 * soca);
      estrela(ctx, jx + 34, jy - 46, 26 * soca, alpha("#fff3c4", soca));
      estrela(ctx, jx - 26, jy - 70, 15 * soca, alpha("#fff3c4", soca * 0.8));
    }
  });
  textoForte(ctx, "APROVADO!", LARG / 2, 200, 88, "#8cf0a8", "#14311f", 0.2);
}

// =============================================================== 5 · Opa!
function cena5(ctx: C2D, t: number) {
  const tt = t - CENAS[4].t0;
  const u = tt / CENAS[4].dur;
  const susto = 1.6;
  const shake = tt > susto && tt < susto + 0.4 ? Math.sin(tt * 90) * 9 * (1 - (tt - susto) / 0.4) : 0;
  camera(ctx, lerp(1.1, 1.22, easeOut(u)), 540 + shake, 980, () => {
    ceuSimples(ctx, t, 250);
    telhado(ctx, t, 1560);
    neve(ctx, t, 50, 1, 5);
    const chaoY = 1620;
    sombraChao(ctx, 540, chaoY, 230, 30);
    const piscada = 0;
    const pulinho = tt > susto && tt < susto + 0.55 ? Math.sin(clamp((tt - susto) / 0.55) * Math.PI) : 0;
    noel(ctx, 540, chaoY, 900, {
      t, expr: tt < susto ? "feliz" : "opa", piscada,
      pulo: pulinho * 0.12, bracoE: 30 + pulinho * 90, bracoD: 30 + pulinho * 100,
      abreE: 0.9, abreD: 0.9, anteE: -10, anteD: -14, olhar: tt > susto ? 0.5 : 0,
      headTilt: pulinho * 4, boca: tt > susto + 0.3 ? fala(t, CENAS[4].t0 + 2.1, CENAS[4].t0 + 3.8) : 0,
    });
    // torrada cai da chaminé
    if (tt > 0.35 && tt < susto + 0.1) {
      const p = clamp((tt - 0.35) / (susto - 0.35));
      const ty = 640 + p * p * 900;
      ctx.save();
      ctx.translate(650, ty);
      ctx.rotate(p * 7);
      elipse(ctx, 0, 0, 56, 46, "#d99a4e", 7);
      elipse(ctx, 0, 0, 40, 33, "#f8e4b8", 0);
      ctx.fillStyle = alpha("#a9722f", 0.5);
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-16 + i * 8, -6 + (i % 2) * 14, 5, 0, TAU); ctx.fill(); }
      ctx.restore();
      // linha de movimento
      ctx.fillStyle = alpha("#ffffff", 0.35);
      for (let i = 1; i < 4; i++) ctx.fillRect(640 + i * 6, ty - i * 34, 12, 18);
    }
    if (tt >= susto) {
      for (let i = 0; i < 7; i++) {
        const a = rad(i * 51 + tt * 50);
        const k = Math.max(0, 1 - (tt - susto) * 0.5);
        estrela(ctx, 540 + Math.cos(a) * (250 + 20 * Math.sin(tt * 6 + i)), 820 + Math.sin(a) * 80, 22 * k, alpha("#ffe9a8", 0.9 * k));
      }
    }
  });
  const bate = tt > susto ? 1 : 0;
  textoForte(ctx, "OPA!", LARG / 2, 200, 130 + (bate ? 22 * Math.exp(-(tt - susto) * 4) : 0), "#ffe08a", "#3d2521", 0.2);
}

// =============================================================== 6 · a piscada
function cena6(ctx: C2D, t: number) {
  const tt = t - CENAS[5].t0;
  const u = tt / CENAS[5].dur;
  const shh = tt > 2.6 ? ss(2.6, 3.0, tt) : 0;
  camera(ctx, lerp(1.34, 1.3, easeOut(u)) + shh * 0.34, 540, lerp(915, 640, shh), () => {
    ceuSimples(ctx, t, 260);
    telhado(ctx, t, 1840);
    neve(ctx, t, 40, 1.2, 6);
    const chaoY = 1740;
    sombraChao(ctx, 540, chaoY, 230, 28);
    const pisca = (tt > 1.1 && tt < 1.6) ? 1 : 0;
    const noelOpts = {
      t, expr: (pisca ? "piscando" : "feliz") as any,
      bracoD: lerp(26, 104, shh), anteD: lerp(12, 44, shh), abreD: lerp(0.2, 0.0, shh),
      bracoE: 26, olhar: 0.45, headTilt: lerp(-2, -6, shh), boca: fala(t, CENAS[5].t0 + 0.4, CENAS[5].t0 + 2.3),
    };
    noel(ctx, 540, chaoY, 900, noelOpts);
    if (pisca) brilho(ctx, 660, 300, 140, "#ffe6a8", 0.3);
    if (shh > 0.2) {
      const p = pontosNoel(540, chaoY, 900, noelOpts);
      brilho(ctx, p.maoD.luva[0], p.maoD.luva[1], 60, "#ffffff", 0.15 * shh);
    }
  });
  textoForte(ctx, "shhh…", LARG / 2, 210, 84, "#dbe9ff", "#16233d", 0.22);
}

// =============================================================== 7 · triste de verdade
function cena7(ctx: C2D, t: number) {
  const tt = t - CENAS[6].t0;
  const u = tt / CENAS[6].dur;
  camera(ctx, lerp(1.42, 1.36, easeOut(u)), 540, 930, () => {
    ceuSimples(ctx, t, 280);
    telhado(ctx, t, 1860);
    neve(ctx, t, 38, 1.1, 7);
    const chaoY = 1760;
    sombraChao(ctx, 540, chaoY, 230, 28);
    const tri = ss(0.9, 1.5, tt);
    noel(ctx, 540, chaoY, 900, {
      t, expr: tri > 0.5 ? "triste" : "feliz",
      olhar: -0.5, headTilt: 5 * tri, bracoE: 32, bracoD: 30, respira: Math.sin(tt * 1.6) * 0.8,
      boca: fala(t, CENAS[6].t0 + 2.2, CENAS[6].t0 + 4.6, 0.8),
    });
    if (tt > 0.5) {
      const a = Math.min(1, (tt - 0.5) * 2);
      ctx.save();
      ctx.globalAlpha = a;
      // cartinha na mão
      const p = pontosNoel(540, chaoY, 900, { t, bracoE: 32, bracoD: 30 });
      const cx2 = p.maoD.luva[0] + 10, cy2 = p.maoD.luva[1] - 10;
      ctx.translate(cx2, cy2);
      ctx.rotate(-0.18);
      const carta: P2[] = [[-52, -38], [52, -38], [52, 34], [-52, 34]];
      pintado(ctx, carta, "#fffbf0", "#d8d0c2", [-0.4, -0.9]);
      suave(ctx, carta, true);
      ctx.strokeStyle = "#3d2521"; ctx.lineWidth = 4; ctx.stroke();
      ctx.strokeStyle = alpha("#c9433f", 0.75); ctx.lineWidth = 3;
      for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-34, -14 + i * 16); ctx.lineTo(34, -14 + i * 16); ctx.stroke(); }
      ctx.restore();
      textoForte(ctx, "“um casaco, por favor”", 660, 1500, 40, "#ffd9e6", "#2b1220", 0.26);
    }
  });
  textoForte(ctx, "nem toda lista pede brinquedo", LARG / 2, 200, 52, "#dbe9ff", "#16233d", 0.26);
}

// =============================================================== 8 · bravo de mentirinha
function cena8(ctx: C2D, t: number) {
  const tt = t - CENAS[7].t0;
  const u = tt / CENAS[7].dur;
  const bravo = tt > 0.9 && tt < 3.0;
  camera(ctx, lerp(1.16, 1.26, easeOut(u)), 540, 960, () => {
    ceuSimples(ctx, t, 240);
    telhado(ctx, t, 1600);
    neve(ctx, t, 45, 1, 8);
    const chaoY = 1640;
    sombraChao(ctx, 540, chaoY, 230, 28);
    const rindoFim = tt > 3.5;
    noel(ctx, 540, chaoY, 900, {
      t, expr: rindoFim ? "rindo" : bravo ? "bravo" : "feliz",
      bracoE: bravo ? 58 : 22, anteE: bravo ? 62 : 10,
      bracoD: bravo ? 58 : 22, anteD: bravo ? 62 : 10,
      inclina: bravo ? 4 : 0, headTilt: bravo ? -3 : 0, olhar: 0.25,
      boca: bravo ? fala(t, CENAS[7].t0 + 1.2, CENAS[7].t0 + 2.8, 0.9) : 0,
    });
    if (tt < 3.2) {
      const gx = 830, gy = 1680;
      ctx.save();
      ctx.translate(gx + Math.sin(tt * 1.4) * 8, gy);
      elipse(ctx, 0, 0, 76, 62, "#22222c", 5);
      elipse(ctx, 44, -76, 42, 38, "#22222c", 5);
      const orelha = (dx: number, r: number) => {
        ctx.beginPath(); ctx.moveTo(dx - r * 0.7, -96); ctx.lineTo(dx, -132); ctx.lineTo(dx + r * 0.7, -96); ctx.closePath();
        ctx.fillStyle = "#22222c"; ctx.fill(); ctx.strokeStyle = "#0d0d12"; ctx.lineWidth = 4; ctx.stroke();
      };
      orelha(22, 16); orelha(64, 16);
      elipse(ctx, 34, -78, 8, 9, "#ffe08a");
      elipse(ctx, 56, -78, 8, 9, "#ffe08a");
      traco(ctx, [[-64, 12], [-128, -24], [-104, -92]], 16, "#22222c", 4);
      textoForte(ctx, "miau!", 44, -160, 34, "#ffe08a", "#1c1c24", 0.25);
      ctx.restore();
      // enfeite quebrado no chão
      elipse(ctx, 380, chaoY + 2, 17, 11, "#e8433f", 3);
      elipse(ctx, 414, chaoY + 8, 11, 8, "#f6c944", 3);
      elipse(ctx, 350, chaoY + 10, 9, 6, "#4aa8e0", 3);
    }
  });
  const txt = bravo ? "HMPF!" : tt > 3.5 ? "ha ha ha!" : "…";
  textoForte(ctx, txt, LARG / 2, 200, 112, bravo ? "#ff9c8a" : "#fff3c4", "#3d2521", 0.2);
}

// =============================================================== 9 · rindo à toa
function cena9(ctx: C2D, t: number) {
  const tt = t - CENAS[8].t0;
  const u = tt / CENAS[8].dur;
  camera(ctx, lerp(1.26, 1.14, easeOut(u)), 540, 930, () => {
    ceuSimples(ctx, t, 250);
    telhado(ctx, t, 1660);
    neve(ctx, t, 50, 1, 9);
    const chaoY = 1680;
    sombraChao(ctx, 540, chaoY, 240, 30);
    const gargalhada = Math.sin(tt * 9) * 0.5 + 0.5;
    noel(ctx, 540, chaoY, 900, {
      t, expr: "rindo", respira: gargalhada,
      inclina: Math.sin(tt * 9) * 2.6,
      bracoE: 24 + gargalhada * 12, bracoD: 24 + gargalhada * 12,
      headTilt: Math.sin(tt * 9) * 3.4, ladoTouca: 1,
      boca: fala(t, CENAS[8].t0 + 0.4, CENAS[8].t0 + 2.6, 1) * 0.7 + 0.35,
    });
    for (let i = 0; i < 7; i++) {
      const a = rad(i * 51 + tt * 45);
      const r = 280 + 26 * Math.sin(tt * 4 + i);
      estrela(ctx, 540 + Math.cos(a) * r, 900 + Math.sin(a) * r * 0.55, 16 + 7 * Math.sin(tt * 6 + i), alpha("#ffe6a8", 0.85));
    }
  });
  textoForte(ctx, "HA HA HA!", LARG / 2, 200, 104, "#ffd86b", "#3d2521", 0.22);
}

// =============================================================== 10 · detalhes do uniforme
function cena10(ctx: C2D, t: number) {
  const tt = t - CENAS[9].t0;
  const u = tt / CENAS[9].dur;
  camera(ctx, lerp(1.02, 1.14, easeOut(u)), 540, 1000, () => {
    ceuSimples(ctx, t, 250);
    telhado(ctx, t, 1640);
    neve(ctx, t, 45, 1, 10);
    const chaoY = 1580;
    sombraChao(ctx, 520, chaoY, 205, 26);
    const passos = tt * 1.5;
    noel(ctx, 520, chaoY, 880, {
      t, vista: "lado", expr: "feliz",
      passo: Math.sin(passos * 6.2) * 0.9, pulo: Math.abs(Math.sin(passos * 6.2)) * 0.02,
      bracoD: 26, bracoE: 22, olhar: 0.4, boca: fala(t, CENAS[9].t0 + 0.5, CENAS[9].t0 + 2.4),
    });
    const anc = pontosNoel(520, chaoY, 880, { bracoD: 26, bracoE: 22 });
    type Marca = { nome: string; p: P2; tx: number; ty: number; al: "left" | "right"; t0: number };
    const marcas: Marca[] = [
      { nome: "touca", p: anc.touca, tx: 690, ty: 610, al: "left", t0: 1.15 },
      { nome: "óculos", p: anc.olhos, tx: 330, ty: 800, al: "right", t0: 0.3 },
      { nome: "cinto", p: [anc.cinto[0] - 120, anc.cinto[1]], tx: 270, ty: 1130, al: "right", t0: 2.0 },
      { nome: "luvas", p: [anc.maoD.luva[0], anc.maoD.luva[1]], tx: 812, ty: 1385, al: "left", t0: 2.9 },
    ];
    marcas.forEach(({ nome, p: mp, tx, ty, al, t0 }) => {
      const a = ss(t0 + CENAS[9].t0, t0 + CENAS[9].t0 + 0.35, t);
      if (a <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = a;
      const ex = al === "left" ? tx - 14 : tx + 14;
      ctx.strokeStyle = alpha("#ffffff", 0.9); ctx.lineWidth = 4; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(mp[0], mp[1]); ctx.lineTo(ex, ty + 15); ctx.stroke();
      elipse(ctx, mp[0], mp[1], 14, 14, "#ffffff", 4);
      elipse(ctx, mp[0], mp[1], 6, 6, "#ffe08a");
      textoForte(ctx, nome, tx, ty, 44, "#fff6da", "#2a1b18", 0.26, al);
      ctx.restore();
    });
  });
  textoForte(ctx, "os detalhes", LARG / 2, 200, 74, "#fff6da", "#3d2521", 0.22);
}

// =============================================================== 11 · a volta ao céu
function cena11(ctx: C2D, t: number) {
  const tt = t - CENAS[10].t0;
  const u = tt / CENAS[10].dur;
  camera(ctx, lerp(1.12, 1.0, easeOut(u)), 540, lerp(1020, 780, easeOut(u)), () => {
    ceuSimples(ctx, t, 220);
    // colinas distantes
    for (const [yy, col, col2] of [[1500, "#c9d9ee", "#a7bcd6"], [1620, "#eaf2ff", "#c3d2e6"]] as [number, string, string][]) {
      const hill: P2[] = [];
      for (let i = 0; i <= 12; i++) hill.push([-300 + i * 140, yy + Math.sin(i * 1.1) * 40]);
      hill.push([LARG + 300, ALT + 400], [-300, ALT + 400]);
      pintado(ctx, hill, col, col2, [0, -1]);
      suave(ctx, hill, true);
    }
    // trenó subindo
    const p = easeOut(clamp(tt / 3.6));
    const tx = lerp(210, 560, p), ty = lerp(1500, 560, p);
    const ang = -0.5;
    ctx.save();
    ctx.translate(tx, ty);
    ctx.rotate(ang * 0.45);
    ctx.scale(1.25, 1.25);
    // renas (equipe puxando o trenó, de perfil, com galhada e sinos)
    const rena = (dx: number, dy: number, esc: number, fase: number) => {
      ctx.save();
      ctx.translate(dx, dy + Math.sin(t * 3 + fase) * 8);
      ctx.scale(esc, esc);
      const m1 = "#96603a", m2 = "#74471f";
      // pernas em voo (para trás)
      for (const [px, py, tx2, ty2] of [[30, -14, 4, 34], [18, -12, 2, 52], [-26, -16, -52, 30], [-38, -18, -62, 46]] as [number, number, number, number][])
        traco(ctx, [[px, py], [lerp(px, tx2, 0.5) + 6, lerp(py, ty2, 0.5)], [tx2, ty2]], 11, m2, 4);
      // corpo
      elipse(ctx, 0, -34, 62, 32, m1, 5);
      // peito e cauda
      elipse(ctx, 46, -40, 26, 26, m1, 5);
      elipse(ctx, -60, -42, 14, 12, "#f7e9cf", 4);
      // pescoço e cabeça
      traco(ctx, [[48, -52], [56, -72], [66, -92]], 26, m1, 5);
      elipse(ctx, 74, -100, 25, 20, m1, 5);
      // focinho comprido
      elipse(ctx, 96, -92, 20, 12, m2, 4);
      elipse(ctx, 93, -88, 6, 4, "#2e2523");
      // olho e orelha
      elipse(ctx, 78, -108, 6, 6, "#2e2523");
      elipse(ctx, 62, -114, 12, 15, m1, 4);
      elipse(ctx, 62, -114, 7, 10, "#c98d6a", 0);
      // galhada
      const g = "#e8d3ae";
      for (const gx of [66, 84]) {
        traco(ctx, [[gx, -118], [gx - 3, -138], [gx - 6, -156]], 6, g, 4);
        traco(ctx, [[gx - 2, -132], [gx - 14, -140], [gx - 26, -146]], 5, g, 4);
        traco(ctx, [[gx - 4, -146], [gx + 6, -156], [gx + 16, -164]], 5, g, 4);
        traco(ctx, [[gx - 6, -156], [gx - 14, -165], [gx - 22, -172]], 4, g, 4);
      }
      // arreio vermelho + sino
      traco(ctx, [[40, -56], [32, -36], [26, -14]], 9, "#cf222d", 4);
      elipse(ctx, 32, -34, 7, 7, "#f0b93f", 3);
      traco(ctx, [[-8, -58], [-5, -36], [-2, -12]], 9, "#cf222d", 4);
      ctx.restore();
    };
    brilho(ctx, 280, -40, 260, "#9fc2ff", 0.12);
    // rédeas do trenó até a dupla de renas
    traco(ctx, [[176, -6], [220, 6], [268, 6]], 7, "#6d3f22", 3);
    traco(ctx, [[176, -16], [226, -22], [282, -24]], 6, "#6d3f22", 3);
    rena(236, 22, 0.82, 0.6);
    rena(360, -6, 0.78, 0.0);
    // trenó vermelho
    const treno: P2[] = [[-170, 20], [150, 20], [176, -14], [140, -34], [-130, -34], [-196, -4]];
    pintado(ctx, treno, "#cf222d", "#7d0f16", [-0.4, -0.9]);
    suave(ctx, treno, true);
    ctx.strokeStyle = "#4d0a0e"; ctx.lineWidth = 6; ctx.stroke();
    traco(ctx, [[-130, -36], [-156, -60], [-176, -86]], 12, "#e9b44a");
    traco(ctx, [[-120, -36], [-136, -58], [-148, -80]], 12, "#e9b44a");
    presentinho(ctx, -80, -78, 42, 5, 0.1, "#2f9e5e");
    presentinho(ctx, -16, -92, 38, 5, -0.1, "#3a6fd1");
    presentinho(ctx, 44, -70, 34, 5, 0.2, "#d9467a");
    // Papai Noel sentado no trenó, segurando as rédeas
    ctx.save();
    ctx.translate(-18, -46);
    ctx.scale(0.42, 0.42);
    noel(ctx, 0, 0, 620, {
      t, expr: "feliz", bracoD: 86, anteD: 8, bracoE: 68, anteE: 10,
      abreD: 0.3, olhar: 0.5, semDetalhes: false,
    });
    ctx.restore();
    ctx.restore();
    // rastro de estrelas
    for (let i = 0; i < 22; i++) {
      const k = ((tt * 0.6 + i * 0.12) % 1);
      const sx = tx + 60 + (hash(i) - 0.5) * 460;
      const sy = ty + 40 + k * 560;
      estrela(ctx, sx, sy, 8 + hash(i) * 13 * (1 - k), alpha("#ffe6a8", 0.8 * (1 - k)));
    }
    neve(ctx, t, 45, 1, 11);
  });
  textoForte(ctx, "rumo ao céu", LARG / 2, 200, 72, "#fff6da", "#3d2521", 0.22);
}

// =============================================================== 12 · mensagem final
function cena12(ctx: C2D, t: number) {
  const tt = t - CENAS[11].t0;
  const u = tt / CENAS[11].dur;
  camera(ctx, lerp(1.0, 1.06, easeOut(u)), 540, 960, () => {
    ceuSimples(ctx, t, 200);
    // quintal de neve
    const chao: P2[] = [[-200, 1580], [LARG + 200, 1580], [LARG + 200, ALT + 400], [-200, ALT + 400]];
    pintado(ctx, chao, "#eaf2ff", "#bdd0e6", [0, -1]);
    suave(ctx, chao, true);
    // pinheiro grande aceso
    arvoreGrande(ctx, 236, 1580, 600, t, 1);
    // luzinhas penduradas no alto
    const fio: P2[] = [];
    for (let i = 0; i <= 10; i++) fio.push([60 + i * 96, 700 + Math.sin((i / 10) * Math.PI) * -180]);
    fioLuzes(ctx, fio, t, 14);
    // montinhos de neve
    elipse(ctx, 930, 1590, 150, 26, alpha("#ffffff", 0.9));
    sombraChao(ctx, 652, 1580, 250, 32);
    const aceno = Math.sin(tt * 6) * 0.5 + 0.5;
    noel(ctx, 652, 1580, 900, {
      t, expr: "feliz", bracoD: 100 + aceno * 12, anteD: 52, abreD: 1,
      bracoE: 30, anteE: 20, polegar: aceno > 0.9 ? 1 : 0, headTilt: -3, olhar: -0.35,
      boca: fala(t, CENAS[11].t0 + 0.5, CENAS[11].t0 + 3.6),
    });
    // placa de madeira
    const placa: P2[] = [[318, 1520], [648, 1512], [666, 1636], [300, 1644]];
    pintado(ctx, placa, "#8a5a34", "#5c3a1e", [-0.4, -0.9]);
    suave(ctx, placa, true);
    ctx.strokeStyle = "#3d2412"; ctx.lineWidth = 6; ctx.stroke();
    textoForte(ctx, "FELIZ • NATAL", 482, 1578, 46, "#ffe9a8", "#3d2412", 0.2);
    neve(ctx, t, 90, 1.2, 12);
    brilho(ctx, 540, 900, 700, "#ffe6a8", 0.09 * ss(0, 2, tt));
  });
}

const CENAS_FN = [cena1, cena2, cena3, cena4, cena5, cena6, cena7, cena8, cena9, cena10, cena11, cena12];

/** desenha o quadro no tempo t (segundos) */
export function desenharQuadro(ctx: C2D, t: number) {
  fundo(ctx);
  let idx = 0;
  for (let i = 0; i < CENAS.length; i++) if (t >= CENAS[i].t0 - 1e-6) idx = i;
  const c = CENAS[Math.min(idx, CENAS.length - 1)];
  CENAS_FN[Math.min(idx, CENAS_FN.length - 1)](ctx, t);
  if (c.n !== 12) legenda(ctx, c.legenda, t, c.t0 + 0.25, c.t0 + c.dur - 0.15);
  if (c.n === 12) overlayTitulo(ctx, t);
}

/** título e créditos finais por cima (aparecem só na cena 12) */
export function overlayTitulo(ctx: C2D, t: number) {
  const t0 = CENAS[11].t0;
  if (t < t0) return;
  const a = ss(t0 + 0.2, t0 + 1.0, t);
  ctx.save();
  ctx.globalAlpha = a;
  textoForte(ctx, "Um Natal com", LARG / 2, 300, 58, "#dbe9ff", "#16233d", 0.26);
  textoForte(ctx, "Papai Noel", LARG / 2, 384, 92, "#ffd86b", "#3d2521", 0.22);
  ctx.restore();
}

// =============================================================== fala + legendas
/** abertura de boca 0..1: ritmo de conversa (determinístico) */
export function fala(t: number, t0: number, t1: number, forca = 1) {
  if (t < t0 || t > t1) return 0;
  const u = (t - t0) / (t1 - t0);
  const env = Math.min(1, u * 8, (1 - u) * 8);
  const r = 0.5 + 0.5 * Math.sin(t * 15.3) * Math.sin(t * 7.1 + 1.3);
  return clamp(r * env * forca);
}

/** quebra o texto em linhas de até `max` caracteres */
export function quebrar(txt: string, max: number): string[] {
  const palavras = txt.split(" ");
  const linhas: string[] = [];
  let atual = "";
  for (const p of palavras) {
    if ((atual + " " + p).trim().length > max && atual) {
      linhas.push(atual.trim());
      atual = p;
    } else atual += " " + p;
  }
  if (atual.trim()) linhas.push(atual.trim());
  return linhas;
}

/** legenda com contorno, na parte de baixo do quadro */
export function legenda(ctx: C2D, txt: string, t: number, t0: number, t1: number, y = 1790, tam = 48) {
  const a = Math.min(1, Math.max(0, Math.min((t - t0) * 3, (t1 - t) * 3)));
  if (a <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = a;
  const alt = 300;
  const g2 = ctx.createLinearGradient(0, y - alt, 0, ALT);
  g2.addColorStop(0, "rgba(6,10,22,0)");
  g2.addColorStop(0.45, "rgba(6,10,22,0.45)");
  g2.addColorStop(1, "rgba(6,10,22,0.62)");
  ctx.fillStyle = g2;
  ctx.fillRect(0, y - alt, LARG, ALT - (y - alt));
  const linhas = quebrar(txt, 30);
  linhas.forEach((l, i) => {
    textoForte(ctx, l, LARG / 2, y + i * (tam * 1.22), tam, "#fffdf6", "#1b120d", 0.28);
  });
  ctx.restore();
}
