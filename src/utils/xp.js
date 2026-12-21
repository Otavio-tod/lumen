// Calcula o nível do usuário com base nos minutos de foco.
// Regras:
// - 1 minuto de foco = 1 XP
// - O usuário começa no nível 1
// - Para sair do nível N são necessários N * 100 XP
// - O XP que sobra passa para o próximo nível
// - Minutos inválidos ou negativos viram 0
// - Os minutos são arredondados para baixo
//
// Retorna { nivel, xpNoNivel, xpParaProximo } onde
// xpParaProximo = total de XP que o nível atual exige (nivel * 100).

export function calcularNivel(minutos) {
  // Converte para número. Se não for válido ou for negativo, usa 0.
  let totalXP = Number(minutos);
  if (!Number.isFinite(totalXP) || totalXP < 0) {
    totalXP = 0;
  } else {
    totalXP = Math.floor(totalXP);
  }

  let nivel = 1;
  let xpRestante = totalXP;

  // Sobe de nível enquanto o XP restante cumprir a exigência do nível atual.
  // O XP gasto em cada nível não volta mais; o que sobra leva para o próximo.
  while (xpRestante >= nivel * 100) {
    xpRestante -= nivel * 100;
    nivel += 1;
  }

  return {
    nivel,
    xpNoNivel: xpRestante,
    xpParaProximo: nivel * 100,
  };
}
