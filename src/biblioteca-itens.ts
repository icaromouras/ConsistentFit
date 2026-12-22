import type { AreaEx } from "./types";

/**
 * Os exercícios que vêm com o app: nome, subgrupo, outros nomes pelos quais são
 * conhecidos e como executar. As imagens (início, fim e miniatura) ficam em
 * public/exercicios, com o id no nome do arquivo. O id nunca muda: é por ele que
 * o app sabe o que já entregou ao catálogo de cada um (ver src/biblioteca.ts).
 *
 * Gerado por estudio/gerar.py a partir de estudio/lista.txt; não edite aqui.
 */
export interface ItemBiblioteca {
  id: string;
  area: AreaEx;
  /** subgrupo sugerido; vazio nas áreas que não se dividem */
  sub: string;
  nome: string;
  /** outros nomes do mesmo exercício, para não repetir o que a pessoa já cadastrou */
  outros: string[];
  obs: string;
  /** largura ÷ altura das imagens, para a tela reservar o espaço delas */
  prop: number;
}

export const ITENS: ItemBiblioteca[] = [
  {
    id: "supino-inclinado-smith", area: "peito", sub: "Superior", prop: 0.911,
    nome: "Supino inclinado no smith",
    outros: ["supino inclinado smith machine", "supino inclinado na barra guiada", "supino inclinado 30 no smith", "supino inclinado 45 no smith"],
    obs: "Banco a 30°, com a barra descendo no alto do peito. Escápulas juntas e pés firmes no chão. Desça até quase tocar o peito, com os cotovelos um pouco abaixo da linha dos ombros. Suba sem travar os cotovelos.",
  },
  {
    id: "supino-inclinado-halteres", area: "peito", sub: "Superior", prop: 0.87,
    nome: "Supino inclinado com halteres",
    outros: ["supino inclinado halter", "supino inclinado 30 com halteres", "supino inclinado 45 com halteres", "supino com halteres no banco inclinado"],
    obs: "Banco a 30°, escápulas juntas e pés firmes no chão. Desça os halteres ao lado do peito, com o antebraço na vertical. Suba até ficarem acima dos ombros, sem bater um no outro.",
  },
  {
    id: "crucifixo-inclinado-halteres", area: "peito", sub: "Superior", prop: 0.86,
    nome: "Crucifixo inclinado com halteres",
    outros: ["crucifixo inclinado", "voador inclinado com halteres", "fly inclinado com halteres", "crucifixo com halteres no banco inclinado"],
    obs: "Banco a 30°, palmas viradas uma para a outra. Abra os braços em arco, com o cotovelo levemente dobrado e sempre no mesmo ângulo, até sentir o peito alongar. Volte pelo mesmo arco.",
  },
  {
    id: "crucifixo-inclinado-polia", area: "peito", sub: "Superior", prop: 1.181,
    nome: "Crucifixo inclinado na polia dupla",
    outros: ["crucifixo inclinado na polia", "crucifixo inclinado no cross over", "fly inclinado na polia", "crucifixo na polia no banco inclinado", "crucifixo na polia dupla no banco inclinado", "crucifixo inclinado na polia baixa"],
    obs: "Banco a 30° no meio das torres e polias embaixo. Abra os braços com o cotovelo levemente dobrado até sentir o peito alongar. Feche em arco até as mãos quase se tocarem acima do peito.",
  },
  {
    id: "supino-inclinado-polia", area: "peito", sub: "Superior", prop: 1.181,
    nome: "Supino inclinado na polia dupla",
    outros: ["supino inclinado na polia", "supino inclinado no cross over"],
    obs: "Banco a 30° no meio das torres e polias embaixo. Comece com as mãos ao lado do peito e os cotovelos abaixo dos ombros. Empurre para cima e para dentro, aproximando as mãos no final.",
  },
  {
    id: "crossover-baixa", area: "peito", sub: "Superior", prop: 1.181,
    nome: "Crossover de baixo para cima",
    outros: ["crossover polia baixa", "crossover baixo", "cross over polia baixa", "crossover inclinado", "crucifixo em pé na polia baixa", "crucifixo na polia baixa", "crossover em pé na polia baixa"],
    obs: "Polias embaixo, um passo à frente das torres e um pé adiantado. Braços abertos e cotovelos levemente dobrados. Suba as mãos em arco até se encontrarem na altura do rosto, sem jogar o tronco para trás.",
  },
  {
    id: "supino-reto-smith", area: "peito", sub: "Médio", prop: 1.059,
    nome: "Supino reto no smith",
    outros: ["supino reto smith machine", "supino na barra guiada", "supino no smith"],
    obs: "Banco reto, com a barra descendo no meio do peito. Escápulas juntas e pés firmes no chão. Desça até quase tocar o peito, com os cotovelos a uns 60° do tronco. Suba sem travar os cotovelos.",
  },
  {
    id: "supino-reto-halteres", area: "peito", sub: "Médio", prop: 1.032,
    nome: "Supino reto com halteres",
    outros: ["supino com halteres", "supino reto halter"],
    obs: "Escápulas juntas, pés firmes no chão. Desça os halteres ao lado do peito, com o antebraço na vertical. Suba até ficarem acima dos ombros, sem bater um no outro.",
  },
  {
    id: "crucifixo-reto-halteres", area: "peito", sub: "Médio", prop: 0.941,
    nome: "Crucifixo reto com halteres",
    outros: ["crucifixo com halteres", "crucifixo reto", "fly com halteres"],
    obs: "Deitado no banco reto, palmas viradas uma para a outra. Abra os braços em arco, com o cotovelo levemente dobrado, até a linha do peito. Volte pelo mesmo arco, sem encostar os halteres.",
  },
  {
    id: "crucifixo-reto-polia", area: "peito", sub: "Médio", prop: 1.181,
    nome: "Crucifixo reto na polia dupla",
    outros: ["crucifixo reto na polia", "crucifixo deitado na polia", "crucifixo na polia no banco reto", "crucifixo reto na polia baixa"],
    obs: "Banco reto no meio das torres e polias embaixo. Abra os braços com o cotovelo levemente dobrado até sentir o peito alongar. Feche em arco até as mãos quase se tocarem acima do peito.",
  },
  {
    id: "crossover-media", area: "peito", sub: "Médio", prop: 1.181,
    nome: "Crossover na altura do peito",
    outros: ["crossover polia media", "crossover", "cross over", "crucifixo em pé na polia", "crucifixo na polia", "crucifixo na polia dupla", "crucifixo na polia media", "crucifixo em pé na polia media", "crucifixo no crossover", "crucifixo na altura do peito", "crossover na polia", "crossover em pé", "crossover medio"],
    obs: "Polias na altura do peito, um passo à frente das torres e um pé adiantado. Cotovelos levemente dobrados, sempre no mesmo ângulo. Feche os braços até as mãos se encontrarem na frente do peito e volte devagar.",
  },
  {
    id: "supino-polia-em-pe", area: "peito", sub: "Médio", prop: 1.092,
    nome: "Supino em pé na polia dupla",
    outros: ["supino em pé na polia", "supino em pé no cross over", "chest press na polia", "supino na polia media", "supino em pé na polia media"],
    obs: "Polias na altura do peito, de costas para as torres e com um pé adiantado. Comece com as mãos ao lado do peito. Empurre para a frente até quase esticar os braços, aproximando as mãos. Tronco firme.",
  },
  {
    id: "crossover-alta", area: "peito", sub: "Inferior", prop: 1.181,
    nome: "Crossover de cima para baixo",
    outros: ["crossover polia alta", "crossover alto", "cross over polia alta", "crucifixo em pé na polia alta", "crucifixo na polia alta", "crossover em pé na polia alta"],
    obs: "Polias no alto, um passo à frente das torres e o tronco pouco inclinado para a frente. Cotovelos levemente dobrados. Desça as mãos em arco até se encontrarem na frente do quadril. Volte devagar até a linha dos ombros.",
  },
  {
    id: "puxada-aberta", area: "costas", sub: "Dorsal", prop: 0.72,
    nome: "Puxada frontal aberta",
    outros: ["puxada alta", "puxada frontal", "puxada aberta", "pulley frente", "puxador frente", "pulley costas", "lat pulldown", "puxada na polia alta", "puxada alta aberta", "puxada aberta na polia", "puxada aberta na polia alta", "puxada com pegada aberta", "puxada frontal com pegada aberta", "puxada frontal na polia", "puxada frontal na polia alta"],
    obs: "Coxas presas no apoio e mãos bem mais abertas que os ombros. Incline o tronco só um pouco para trás. Puxe a barra até o alto do peito, levando os cotovelos para baixo. Suba devagar até esticar os braços.",
  },
  {
    id: "puxada-triangulo", area: "costas", sub: "Dorsal", prop: 0.72,
    nome: "Puxada com triângulo",
    outros: ["puxada fechada", "pulley triangulo", "puxada neutra", "puxada frontal com triangulo", "puxada com pegada neutra", "puxada alta com triangulo", "puxada com triangulo na polia", "puxada com triangulo na polia alta"],
    obs: "Coxas presas no apoio, palmas viradas uma para a outra. Puxe o triângulo até o alto do peito, com os cotovelos passando perto do corpo. Suba devagar até esticar os braços.",
  },
  {
    id: "puxada-supinada", area: "costas", sub: "Dorsal", prop: 0.72,
    nome: "Puxada supinada",
    outros: ["puxada invertida", "pulley supinado", "puxada com pegada supinada", "puxada supinada na polia", "puxada supinada na polia alta", "puxada frontal supinada"],
    obs: "Palmas viradas para você, mãos na largura dos ombros. Puxe a barra até o alto do peito, com os cotovelos à frente e perto do corpo. Suba devagar até esticar os braços.",
  },
  {
    id: "puxada-unilateral-polia", area: "costas", sub: "Dorsal", prop: 0.72,
    nome: "Puxada unilateral ajoelhado na polia",
    outros: ["puxada unilateral na polia", "puxada unilateral na polia alta"],
    obs: "Polia no alto, de joelhos e de frente para a torre. Comece com o braço esticado para cima. Puxe levando o cotovelo para baixo e para trás, até a lateral do corpo, sem girar o tronco. Faça os dois lados.",
  },
  {
    id: "pulldown-corda", area: "costas", sub: "Dorsal", prop: 0.72,
    nome: "Pulldown com corda",
    outros: ["pulldown", "pullover na polia", "pullover em pé na polia", "pulldown braços estendidos", "pulldown na polia", "pulldown na polia com corda", "pulldown na polia alta", "pulldown na polia alta com corda", "pullover na polia com corda", "pullover na polia alta", "pullover na polia alta com corda", "pullover com corda"],
    obs: "Polia no alto e tronco pouco inclinado para a frente. Braços quase esticados, com o cotovelo sempre no mesmo ângulo. Desça a corda em arco até as coxas. Volte devagar até sentir as costas alongarem.",
  },
  {
    id: "pullover-polia-inclinado", area: "costas", sub: "Dorsal", prop: 1.181,
    nome: "Pullover na polia no banco inclinado",
    outros: ["pullover inclinado na polia"],
    obs: "Banco a 35°, cabeça do lado da torre e polia na altura da cabeça. Comece com os braços esticados para trás. Traga a corda em arco até a linha da barriga, com o cotovelo quase esticado. Volte devagar.",
  },
  {
    id: "remada-serrote", area: "costas", sub: "Dorsal", prop: 1.066,
    nome: "Remada serrote com halter",
    outros: ["serrote", "remada unilateral com halter", "remada serrote", "remada serrote unilateral", "serrote com halter", "serrote unilateral"],
    obs: "Joelho e mão apoiados no banco, costas retas e quase na horizontal. Comece com o braço esticado. Puxe o halter em direção ao quadril, com o cotovelo perto do corpo e sem girar o tronco. Faça os dois lados.",
  },
  {
    id: "pullover-halter", area: "costas", sub: "Dorsal", prop: 1.181,
    nome: "Pullover com halter",
    outros: ["pullover", "pull over"],
    obs: "Deitado no banco reto, segure o halter com as duas mãos acima do peito. Desça em arco para trás da cabeça, com o cotovelo levemente dobrado, até sentir as costas alongarem. A lombar não sai do banco. Volte pelo mesmo arco.",
  },
  {
    id: "remada-baixa-triangulo", area: "costas", sub: "Meio das costas", prop: 1.181,
    nome: "Remada baixa com triângulo",
    outros: ["remada baixa", "remada sentada na polia", "remada baixa na polia", "remada baixa na polia com triangulo", "remada baixa sentada", "remada sentada com triangulo", "remada sentada na polia com triangulo", "remada baixa no cabo com triangulo"],
    obs: "Joelhos levemente dobrados e coluna reta. Deixe os braços esticarem sem arredondar as costas. Puxe o triângulo até a barriga, juntando as escápulas. O tronco quase não se mexe.",
  },
  {
    id: "remada-unilateral-polia", area: "costas", sub: "Meio das costas", prop: 0.913,
    nome: "Remada unilateral na polia",
    outros: ["remada unilateral em pé na polia", "remada em pé na polia"],
    obs: "Polia na altura da barriga, um pé adiantado e tronco pouco inclinado. Comece com o braço esticado. Puxe até o lado da barriga, com o cotovelo perto do corpo e sem girar o tronco. Faça os dois lados.",
  },
  {
    id: "remada-inclinado-polia", area: "costas", sub: "Meio das costas", prop: 1.181,
    nome: "Remada no banco inclinado na polia",
    outros: ["remada apoiada na polia", "remada com apoio no peito na polia", "remada inclinada na polia"],
    obs: "Banco a 40°, de frente para a torre e com as polias embaixo. Peito apoiado o tempo todo. Comece com os braços esticados. Puxe os cotovelos para trás, juntando as escápulas, e volte devagar.",
  },
  {
    id: "remada-inclinado-halteres", area: "costas", sub: "Meio das costas", prop: 1.066,
    nome: "Remada no banco inclinado com halteres",
    outros: ["remada apoiada com halteres", "remada com apoio no peito", "remada inclinada com halteres"],
    obs: "Banco a 35° e peito apoiado o tempo todo. Comece com os braços esticados para baixo. Puxe os halteres em direção ao quadril, juntando as escápulas. Desça devagar.",
  },
  {
    id: "remada-curvada-smith", area: "costas", sub: "Meio das costas", prop: 0.723,
    nome: "Remada curvada no smith",
    outros: ["remada no smith", "remada curvada smith machine"],
    obs: "Joelhos levemente dobrados, tronco inclinado a uns 50° e costas retas. Puxe a barra até a barriga, levando os cotovelos para trás. Desça devagar até esticar os braços, sem levantar o tronco.",
  },
  {
    id: "encolhimento-smith", area: "costas", sub: "Trapézio", prop: 0.862,
    nome: "Encolhimento no smith",
    outros: ["encolhimento de ombros no smith", "encolhimento smith machine"],
    obs: "Barra na frente das coxas e braços esticados. Suba os ombros em direção às orelhas, na vertical, sem girar. Segure um segundo no alto e desça devagar.",
  },
  {
    id: "encolhimento-halteres", area: "costas", sub: "Trapézio", prop: 0.72,
    nome: "Encolhimento com halteres",
    outros: ["encolhimento de ombros com halteres"],
    obs: "Halteres ao lado do corpo e braços esticados. Suba os ombros em direção às orelhas, na vertical, sem girar. Segure um segundo no alto e desça devagar.",
  },
  {
    id: "desenvolvimento-smith", area: "ombro", sub: "Anterior", prop: 0.781,
    nome: "Desenvolvimento no smith",
    outros: ["desenvolvimento sentado no smith", "desenvolvimento smith machine"],
    obs: "Banco a 80°, com a barra descendo rente ao rosto. Costas apoiadas no encosto. Desça até a altura do queixo, com os cotovelos um pouco à frente da barra. Suba sem travar os cotovelos.",
  },
  {
    id: "desenvolvimento-halteres", area: "ombro", sub: "Anterior", prop: 0.72,
    nome: "Desenvolvimento com halteres",
    outros: ["desenvolvimento sentado com halteres"],
    obs: "Banco a 80° e costas apoiadas no encosto. Comece com os halteres na altura das orelhas e o antebraço na vertical. Suba até quase esticar os braços e desça devagar.",
  },
  {
    id: "desenvolvimento-polia", area: "ombro", sub: "Anterior", prop: 1.069,
    nome: "Desenvolvimento sentado na polia dupla",
    outros: ["desenvolvimento na polia", "desenvolvimento na polia dupla", "desenvolvimento no cross over"],
    obs: "Banco a 80° no meio das torres e polias embaixo. Comece com as mãos na altura das orelhas. Empurre para cima até quase esticar os braços e desça devagar. Costas sempre no encosto.",
  },
  {
    id: "desenvolvimento-arnold", area: "ombro", sub: "Anterior", prop: 0.72,
    nome: "Desenvolvimento Arnold",
    outros: ["arnold press", "desenvolvimento arnold com halteres"],
    obs: "Banco a 80°. Comece com os halteres na frente dos ombros e as palmas viradas para você. Suba abrindo os cotovelos e girando as mãos, até terminar com as palmas para a frente. Volte pelo mesmo caminho.",
  },
  {
    id: "elevacao-frontal-corda", area: "ombro", sub: "Anterior", prop: 0.989,
    nome: "Elevação frontal na polia com corda",
    outros: ["elevação frontal na polia", "elevação frontal com corda", "elevação frontal na polia baixa", "elevação frontal na polia baixa com corda"],
    obs: "Polia embaixo, de costas para a torre e com a corda passando entre as pernas. Suba os braços quase esticados até a altura dos ombros. Desça devagar, sem balançar o tronco.",
  },
  {
    id: "elevacao-frontal-halteres", area: "ombro", sub: "Anterior", prop: 0.72,
    nome: "Elevação frontal com halteres",
    outros: ["elevação frontal"],
    obs: "Halteres na frente das coxas e palmas viradas para trás. Suba os braços quase esticados até a altura dos ombros. Desça devagar, sem balançar o tronco.",
  },
  {
    id: "elevacao-lateral-halteres", area: "ombro", sub: "Lateral", prop: 0.947,
    nome: "Elevação lateral com halteres",
    outros: ["elevação lateral"],
    obs: "Tronco parado e cotovelos levemente dobrados. Suba os braços para os lados, um pouco à frente do corpo, até a altura dos ombros. Desça devagar, sem encolher os ombros.",
  },
  {
    id: "elevacao-lateral-polia", area: "ombro", sub: "Lateral", prop: 0.985,
    nome: "Elevação lateral na polia",
    outros: ["elevação lateral unilateral na polia", "elevação lateral no cabo", "elevação lateral no cross over", "elevação lateral na polia baixa", "elevação lateral unilateral na polia baixa"],
    obs: "Polia embaixo, de lado para a torre. Segure com a mão mais longe dela, com o cabo passando na frente do corpo. Suba o braço para o lado até a altura do ombro e desça devagar. Faça os dois lados.",
  },
  {
    id: "elevacao-lateral-por-tras", area: "ombro", sub: "Lateral", prop: 1.066,
    nome: "Elevação lateral na polia por trás do corpo",
    outros: ["elevação lateral por trás", "elevação lateral na polia por trás", "elevação lateral na polia baixa por trás", "elevação lateral unilateral na polia por trás"],
    obs: "Polia embaixo, de lado para a torre. Segure com a mão mais longe dela, com o cabo passando por trás do corpo. Suba o braço para o lado até a altura do ombro e desça devagar. Faça os dois lados.",
  },
  {
    id: "face-pull", area: "ombro", sub: "Posterior", prop: 0.915,
    nome: "Face pull na polia",
    outros: ["face pull", "face pull com corda", "puxada para o rosto", "face pull na polia alta", "face pull na polia com corda", "face pull na polia alta com corda"],
    obs: "Polia na altura do rosto e braços esticados à frente. Puxe a corda em direção à testa, abrindo os cotovelos na altura dos ombros e separando as mãos. Volte devagar, sem jogar o tronco para trás.",
  },
  {
    id: "crucifixo-inverso-polia", area: "ombro", sub: "Posterior", prop: 1.181,
    nome: "Crucifixo inverso na polia dupla",
    outros: ["crucifixo inverso na polia", "crucifixo invertido na polia", "voador inverso na polia", "crossover inverso"],
    obs: "Polias na altura dos ombros, de frente para as torres. Cruze os cabos: a mão esquerda segura o da direita, e a direita, o da esquerda. Abra os braços quase esticados até a linha dos ombros. Volte devagar.",
  },
  {
    id: "crucifixo-inverso-inclinado", area: "ombro", sub: "Posterior", prop: 1.092,
    nome: "Crucifixo inverso no banco inclinado",
    outros: ["crucifixo inverso com halteres", "crucifixo invertido com halteres", "voador inverso com halteres", "crucifixo inverso inclinado", "crucifixo inverso inclinado com halteres", "crucifixo inverso com halteres no banco inclinado"],
    obs: "Banco a 35° e peito apoiado. Comece com os halteres embaixo dos ombros. Abra os braços para os lados, com o cotovelo levemente dobrado, até a linha das costas. Desça devagar.",
  },
  {
    id: "elevacao-y-inclinado", area: "ombro", sub: "Posterior", prop: 1.018,
    nome: "Elevação em Y no banco inclinado",
    outros: ["elevação em y", "y raise", "elevação y com halteres"],
    obs: "Banco a 35°, peito apoiado e pouco peso. Suba os braços esticados na diagonal, formando um Y com o tronco e com os polegares para cima. Pare na linha do corpo e desça devagar.",
  },
  {
    id: "rotacao-externa-polia", area: "ombro", sub: "Manguito rotador", prop: 0.92,
    nome: "Rotação externa na polia",
    outros: ["rotação externa de ombro na polia", "rotação externa do ombro"],
    obs: "Polia na altura do cotovelo, no lado oposto ao braço que trabalha. Cotovelo a 90° e colado no corpo. Gire o antebraço para fora, sem descolar o cotovelo. Volte devagar. Pouco peso. Faça os dois lados.",
  },
  {
    id: "rotacao-interna-polia", area: "ombro", sub: "Manguito rotador", prop: 0.966,
    nome: "Rotação interna na polia",
    outros: ["rotação interna de ombro na polia", "rotação interna do ombro"],
    obs: "Polia na altura do cotovelo, no mesmo lado do braço que trabalha. Cotovelo a 90° e colado no corpo. Gire o antebraço para dentro, até a barriga. Volte devagar. Pouco peso. Faça os dois lados.",
  },
  {
    id: "rosca-barra-polia", area: "biceps", sub: "", prop: 0.72,
    nome: "Rosca direta na polia",
    outros: ["rosca na polia", "rosca na polia baixa", "rosca direta na polia baixa", "rosca com barra na polia", "rosca direta na polia com barra", "rosca direta na polia baixa com barra", "rosca biceps na polia", "biceps na polia", "biceps na polia baixa"],
    obs: "Polia embaixo e palmas para cima, na largura dos ombros. Cotovelos parados ao lado do corpo. Suba a barra até perto dos ombros e desça devagar até quase esticar os braços.",
  },
  {
    id: "rosca-martelo-corda", area: "biceps", sub: "", prop: 0.72,
    nome: "Rosca martelo na polia com corda",
    outros: ["rosca martelo na polia", "rosca com corda", "rosca corda", "rosca martelo com corda", "rosca martelo na polia baixa", "rosca martelo na polia baixa com corda", "rosca na polia com corda", "rosca na polia baixa com corda", "biceps com corda", "biceps na polia com corda"],
    obs: "Polia embaixo e palmas viradas uma para a outra. Cotovelos parados ao lado do corpo. Suba a corda até perto dos ombros, sem girar os punhos, e desça devagar.",
  },
  {
    id: "rosca-unilateral-por-tras", area: "biceps", sub: "", prop: 0.811,
    nome: "Rosca unilateral na polia por trás do corpo",
    outros: ["rosca bayesiana", "rosca unilateral na polia", "bayesian curl", "rosca bayesian"],
    obs: "Polia embaixo, de costas para a torre e um passo à frente dela. O braço começa esticado para trás do corpo. Suba a mão dobrando só o cotovelo, sem levar o ombro à frente. Desça devagar. Faça os dois lados.",
  },
  {
    id: "rosca-dupla-polia-alta", area: "biceps", sub: "", prop: 1.181,
    nome: "Rosca na polia alta dupla",
    outros: ["rosca polia alta", "rosca na polia alta", "rosca crucifixo", "rosca duplo biceps na polia", "rosca na polia dupla alta", "rosca na polia alta em cruz", "biceps na polia alta"],
    obs: "Polias um pouco acima dos ombros, no meio das torres e com as palmas para cima. Braços abertos na altura dos ombros. Dobre só os cotovelos, trazendo as mãos até perto da cabeça. Volte devagar.",
  },
  {
    id: "rosca-direta-halteres", area: "biceps", sub: "", prop: 0.72,
    nome: "Rosca direta com halteres",
    outros: ["rosca com halteres", "rosca alternada", "rosca alternada com halteres", "rosca simultanea com halteres"],
    obs: "Palmas para a frente e cotovelos parados ao lado do corpo. Suba os halteres até perto dos ombros, sem balançar o tronco. Desça devagar até quase esticar os braços.",
  },
  {
    id: "rosca-martelo-halteres", area: "biceps", sub: "", prop: 0.72,
    nome: "Rosca martelo com halteres",
    outros: ["rosca martelo", "martelo", "biceps martelo", "rosca martelo alternada"],
    obs: "Palmas viradas uma para a outra e cotovelos parados ao lado do corpo. Suba os halteres sem girar os punhos e sem balançar o tronco. Desça devagar.",
  },
  {
    id: "rosca-inclinada-halteres", area: "biceps", sub: "", prop: 1.106,
    nome: "Rosca no banco inclinado com halteres",
    outros: ["rosca inclinada", "rosca inclinada com halteres", "rosca 45", "rosca banco inclinado", "rosca inclinada 45", "rosca alternada no banco inclinado", "rosca com halteres no banco inclinado", "rosca alternada inclinada", "biceps no banco inclinado"],
    obs: "Banco a 50° e costas apoiadas. Deixe os braços caírem na vertical, atrás da linha do corpo, com as palmas para a frente. Suba dobrando só os cotovelos e desça devagar.",
  },
  {
    id: "rosca-inclinada-polia", area: "biceps", sub: "", prop: 1.181,
    nome: "Rosca no banco inclinado na polia",
    outros: ["rosca inclinada na polia"],
    obs: "Banco a 50°, de costas para as torres e com as polias embaixo. Os braços começam esticados para baixo e para trás. Suba dobrando só os cotovelos, com o braço parado, e desça devagar.",
  },
  {
    id: "rosca-concentrada", area: "biceps", sub: "", prop: 1.034,
    nome: "Rosca concentrada",
    outros: ["rosca concentrada com halter", "biceps concentrado"],
    obs: "Sentado com as pernas abertas, apoie o braço na parte de dentro da coxa. Suba o halter até perto do ombro, sem tirar o braço da coxa. Desça devagar até quase esticar. Faça os dois lados.",
  },
  {
    id: "rosca-spider", area: "biceps", sub: "", prop: 1.054,
    nome: "Rosca spider no banco inclinado",
    outros: ["rosca spider", "spider curl", "rosca aranha"],
    obs: "Banco a 45° e peito apoiado. Deixe os braços caírem na vertical, com as palmas para a frente. Suba dobrando só os cotovelos, sem levar o braço à frente. Desça devagar.",
  },
  {
    id: "triceps-corda", area: "triceps", sub: "", prop: 0.72,
    nome: "Tríceps na polia com corda",
    outros: ["triceps corda", "triceps com corda", "triceps na corda", "triceps pulley corda", "triceps polia corda", "triceps corda na polia alta", "triceps pulley alto com corda"],
    obs: "Polia no alto, tronco pouco inclinado para a frente e cotovelos colados no corpo. Empurre a corda para baixo até esticar os braços, separando as mãos no final. Volte até o antebraço passar um pouco da horizontal.",
  },
  {
    id: "triceps-barra-polia", area: "triceps", sub: "", prop: 0.72,
    nome: "Tríceps na polia com barra",
    outros: ["triceps pulley", "triceps polia", "triceps na polia", "triceps na barra", "triceps barra na polia", "triceps pushdown", "triceps na polia alta", "triceps na polia alta com barra", "triceps com barra reta na polia", "triceps com barra v na polia", "triceps pulley com barra", "triceps pulley com barra reta"],
    obs: "Polia no alto, tronco pouco inclinado para a frente e cotovelos colados no corpo. Empurre a barra para baixo até esticar os braços. Volte até o antebraço passar um pouco da horizontal, sem abrir os cotovelos.",
  },
  {
    id: "triceps-unilateral-polia", area: "triceps", sub: "", prop: 0.72,
    nome: "Tríceps unilateral na polia",
    outros: ["triceps unilateral", "triceps unilateral na polia alta"],
    obs: "Polia no alto, um pouco para o lado do braço que trabalha. Cotovelo colado no corpo. Estique o braço para baixo sem mexer o ombro. Volte devagar. Faça os dois lados.",
  },
  {
    id: "triceps-frances-polia", area: "triceps", sub: "", prop: 1.128,
    nome: "Tríceps francês na polia com corda",
    outros: ["triceps frances na polia", "triceps acima da cabeça na polia", "triceps testa em pé na polia", "triceps na polia acima da cabeça", "triceps frances com corda", "triceps frances na polia baixa com corda", "triceps frances na polia baixa"],
    obs: "Polia na altura da cabeça, de costas para a torre, um pé adiantado e tronco inclinado para a frente. Cotovelos ao lado da cabeça e parados. Estique os braços para a frente e para cima. Volte até sentir o tríceps alongar.",
  },
  {
    id: "triceps-cruzado-polia", area: "triceps", sub: "", prop: 1.181,
    nome: "Tríceps cruzado na polia dupla",
    outros: ["triceps cruzado", "triceps cruzado na polia", "triceps cross over"],
    obs: "Polias no alto, de frente para as torres. Cruze os cabos: a mão esquerda segura o da direita, e a direita, o da esquerda. Cotovelos parados. Estique os braços para baixo e para os lados. Volte devagar.",
  },
  {
    id: "triceps-testa-polia", area: "triceps", sub: "", prop: 1.181,
    nome: "Tríceps testa na polia no banco",
    outros: ["triceps testa na polia", "triceps testa deitado na polia"],
    obs: "Banco reto, cabeça do lado da torre e polia na altura do banco. Braços apontados para o teto, um pouco inclinados para trás. Dobre só os cotovelos, descendo a barra até perto da testa. Estique de novo.",
  },
  {
    id: "triceps-testa-halteres", area: "triceps", sub: "", prop: 1.178,
    nome: "Tríceps testa com halteres",
    outros: ["triceps testa halter"],
    obs: "Deitado no banco reto, braços apontados para o teto e palmas viradas uma para a outra. Dobre só os cotovelos, descendo os halteres ao lado da cabeça. Estique de novo, sem abrir os cotovelos.",
  },
  {
    id: "triceps-frances-halter", area: "triceps", sub: "", prop: 0.72,
    nome: "Tríceps francês com halter",
    outros: ["triceps frances", "triceps frances sentado", "triceps acima da cabeça com halter"],
    obs: "Sentado com as costas apoiadas, segure o halter com as duas mãos acima da cabeça. Dobre os cotovelos, descendo o halter atrás da cabeça. Estique de novo, com os cotovelos apontados para cima.",
  },
  {
    id: "supino-fechado-smith", area: "triceps", sub: "", prop: 1.056,
    nome: "Supino fechado no smith",
    outros: ["supino pegada fechada no smith"],
    obs: "Banco reto, mãos na largura dos ombros. Desça a barra até a parte de baixo do peito, com os cotovelos perto do corpo. Empurre até quase esticar os braços.",
  },
  {
    id: "triceps-coice-halteres", area: "triceps", sub: "", prop: 0.767,
    nome: "Tríceps coice com halteres",
    outros: ["triceps coice", "coice de triceps", "triceps coice com halter"],
    obs: "Tronco inclinado para a frente e costas retas. Braços ao longo do tronco, parados. Estique os cotovelos para trás até o braço ficar reto. Volte devagar, sem baixar os cotovelos.",
  },
  {
    id: "agachamento-smith", area: "inferiores", sub: "Quadríceps", prop: 0.72,
    nome: "Agachamento no smith",
    outros: ["agachamento smith machine", "agachamento na barra guiada", "agachamento guiado"],
    obs: "Barra no trapézio, pés na largura dos ombros e um passo curto à frente da barra. Joelhos na linha dos pés. Desça até a coxa ficar paralela ao chão. Suba empurrando com o pé inteiro.",
  },
  {
    id: "agachamento-goblet", area: "inferiores", sub: "Quadríceps", prop: 0.72,
    nome: "Agachamento goblet com halter",
    outros: ["agachamento goblet", "goblet squat"],
    obs: "Segure o halter na vertical, junto ao peito. Pés um pouco mais abertos que os ombros. Desça com o tronco ereto e os cotovelos por dentro dos joelhos. Suba empurrando com o pé inteiro.",
  },
  {
    id: "agachamento-bulgaro-smith", area: "inferiores", sub: "Quadríceps", prop: 0.893,
    nome: "Agachamento búlgaro no smith",
    outros: ["bulgaro no smith", "agachamento bulgaro smith machine", "agachamento bulgaro no banco no smith"],
    obs: "Peito do pé de trás no banco e pé da frente um passo longo adiante dele. Desça na vertical até a coxa da frente ficar paralela ao chão. Suba empurrando com o pé da frente. Faça os dois lados.",
  },
  {
    id: "agachamento-bulgaro-halteres", area: "inferiores", sub: "Quadríceps", prop: 0.9,
    nome: "Agachamento búlgaro com halteres",
    outros: ["agachamento bulgaro", "bulgaro", "bulgaro com halteres", "agachamento bulgaro no banco com halteres", "bulgaro no banco com halteres"],
    obs: "Peito do pé de trás no banco e pé da frente um passo longo adiante dele. Desça até a coxa da frente ficar paralela ao chão, com o tronco pouco inclinado. Suba empurrando com o pé da frente. Faça os dois lados.",
  },
  {
    id: "afundo-smith", area: "inferiores", sub: "Quadríceps", prop: 0.72,
    nome: "Afundo no smith",
    outros: ["avanço no smith", "passada no smith", "afundo smith machine"],
    obs: "Um pé à frente e o outro atrás, apoiado na ponta. Desça na vertical até o joelho de trás quase tocar o chão. Suba empurrando com o pé da frente. Faça os dois lados.",
  },
  {
    id: "afundo-halteres", area: "inferiores", sub: "Quadríceps", prop: 0.72,
    nome: "Afundo com halteres",
    outros: ["afundo", "avanço", "avanço com halteres", "passada com halteres"],
    obs: "Um pé à frente e o outro atrás, apoiado na ponta. Desça na vertical até o joelho de trás quase tocar o chão, com o tronco ereto. Suba empurrando com o pé da frente. Faça os dois lados.",
  },
  {
    id: "subida-banco-halteres", area: "inferiores", sub: "Quadríceps", prop: 0.72,
    nome: "Subida no banco com halteres",
    outros: ["step up", "step up com halteres", "subida no caixote", "subida no banco"],
    obs: "Pé inteiro apoiado no banco. Suba empurrando com a perna de cima, sem dar impulso com a de baixo. Fique em pé e desça devagar. Faça os dois lados.",
  },
  {
    id: "elevacao-pelvica-smith", area: "inferiores", sub: "Glúteo", prop: 1.181,
    nome: "Elevação pélvica no smith",
    outros: ["elevação de quadril no smith", "hip thrust no smith", "hip thrust smith"],
    obs: "Alto das costas no banco e barra acolchoada no quadril. Pés à frente, de modo que a canela fique na vertical no alto. Suba o quadril até alinhar com o tronco e aperte os glúteos. Desça devagar.",
  },
  {
    id: "elevacao-pelvica-halter", area: "inferiores", sub: "Glúteo", prop: 1.181,
    nome: "Elevação pélvica com halter",
    outros: ["elevação de quadril com halter", "hip thrust com halter"],
    obs: "Alto das costas no banco e halter apoiado no quadril. Canelas na vertical no alto do movimento. Suba o quadril até alinhar com o tronco e aperte os glúteos. Desça devagar.",
  },
  {
    id: "coice-polia", area: "inferiores", sub: "Glúteo", prop: 0.725,
    nome: "Coice na polia",
    outros: ["gluteo na polia", "coice com caneleira na polia", "gluteo coice na polia", "coice de gluteo na polia", "gluteo em pé na polia", "coice na polia baixa", "gluteo na polia baixa", "extensão de quadril na polia"],
    obs: "Polia embaixo e tornozeleira no pé. De frente para a torre, segure nela e incline pouco o tronco. Leve a perna para trás, quase esticada, sem arquear a lombar. Volte devagar. Faça os dois lados.",
  },
  {
    id: "abducao-polia", area: "inferiores", sub: "Glúteo", prop: 0.881,
    nome: "Abdução na polia",
    outros: ["abdução com pé no cabo", "abdução de quadril na polia", "abdução em pé na polia", "abdução no cabo", "abdução com caneleira na polia", "abdução na polia baixa", "abdução de quadril em pé na polia"],
    obs: "Polia embaixo e tornozeleira no pé mais longe da torre. Tronco parado, perna de apoio levemente flexionada. Abra a perna para o lado sem inclinar o corpo. Volte devagar. Faça os dois lados.",
  },
  {
    id: "pull-through", area: "inferiores", sub: "Glúteo", prop: 1.032,
    nome: "Pull through na polia",
    outros: ["pull through", "stiff na polia com corda"],
    obs: "Polia embaixo, de costas para a torre e com a corda passando entre as pernas. Leve o quadril para trás, com as costas retas e os joelhos pouco dobrados. Suba apertando os glúteos, sem puxar com os braços.",
  },
  {
    id: "stiff-smith", area: "inferiores", sub: "Posterior", prop: 0.72,
    nome: "Stiff no smith",
    outros: ["stiff smith machine", "levantamento terra romeno no smith", "terra romeno no smith"],
    obs: "Joelhos levemente dobrados e parados. Leve o quadril para trás e desça a barra rente às pernas, com as costas retas, até sentir o posterior alongar. Suba empurrando o quadril para a frente.",
  },
  {
    id: "stiff-halteres", area: "inferiores", sub: "Posterior", prop: 0.72,
    nome: "Stiff com halteres",
    outros: ["terra romeno com halteres"],
    obs: "Joelhos levemente dobrados e parados. Leve o quadril para trás e desça os halteres rente às pernas, com as costas retas, até sentir o posterior alongar. Suba empurrando o quadril para a frente.",
  },
  {
    id: "flexao-joelho-polia", area: "inferiores", sub: "Posterior", prop: 0.72,
    nome: "Flexão de joelho em pé na polia",
    outros: ["flexão de joelho na polia", "flexora na polia", "flexora em pé na polia", "flexão de perna na polia"],
    obs: "Polia embaixo e tornozeleira no pé. De frente para a torre, segure nela. Dobre o joelho levando o calcanhar em direção ao glúteo, com a coxa parada. Volte devagar. Faça os dois lados.",
  },
  {
    id: "aducao-polia", area: "inferiores", sub: "Adutor", prop: 0.829,
    nome: "Adução na polia",
    outros: ["adução no cabo", "adução de quadril na polia", "adução em pé na polia", "adutora na polia", "adução com caneleira na polia", "adução na polia baixa", "adução com pé no cabo"],
    obs: "Polia embaixo e tornozeleira no pé mais perto da torre. Comece com a perna aberta para o lado dela. Traga a perna até cruzar na frente da outra, sem girar o quadril. Volte devagar. Faça os dois lados.",
  },
  {
    id: "panturrilha-smith", area: "inferiores", sub: "Panturrilha", prop: 0.72,
    nome: "Panturrilha em pé no smith",
    outros: ["panturrilha no smith", "gemeos no smith", "elevação de panturrilha no smith"],
    obs: "Ponta dos pés no degrau e joelhos quase esticados. Desça os calcanhares até sentir a panturrilha alongar. Suba o máximo que der, segure um segundo e desça devagar.",
  },
  {
    id: "panturrilha-halteres", area: "inferiores", sub: "Panturrilha", prop: 0.72,
    nome: "Panturrilha em pé com halteres",
    outros: ["panturrilha com halteres", "gemeos com halteres", "elevação de panturrilha com halteres"],
    obs: "Ponta dos pés no degrau e joelhos quase esticados. Desça os calcanhares até sentir a panturrilha alongar. Suba o máximo que der, segure um segundo e desça devagar.",
  },
  {
    id: "abdominal-corda-polia", area: "core", sub: "Abdômen", prop: 0.726,
    nome: "Abdominal na polia com corda",
    outros: ["abdominal na polia", "abdominal ajoelhado na polia", "abdominal com corda", "crunch na polia", "abdominal no cabo", "abdominal na polia alta", "abdominal na polia alta com corda", "abdominal ajoelhado na polia com corda"],
    obs: "Polia no alto, de joelhos e com a corda ao lado da cabeça. Quadril parado. Enrole o tronco, aproximando as costelas do quadril, sem puxar com os braços. Volte devagar.",
  },
  {
    id: "pallof-press", area: "core", sub: "Abdômen", prop: 0.779,
    nome: "Pallof press na polia",
    outros: ["pallof press", "pallof", "prensa pallof", "anti rotação na polia", "prensa pallof na polia"],
    obs: "Polia na altura do peito, de lado para a torre. Mãos juntas no peito e joelhos levemente dobrados. Estique os braços para a frente sem deixar o cabo girar o tronco. Segure dois segundos e volte. Faça os dois lados.",
  },
  {
    id: "rotacao-tronco-alta", area: "core", sub: "Oblíquo", prop: 0.781,
    nome: "Rotação de tronco na polia alta",
    outros: ["lenhador", "lenhador na polia", "woodchop", "rotação de tronco na polia", "lenhador polia alta"],
    obs: "Polia no alto, de lado para a torre e pés bem afastados. Com os braços quase esticados, puxe na diagonal até o lado de fora do quadril oposto, girando o tronco. Volte devagar. Faça os dois lados.",
  },
  {
    id: "rotacao-tronco-baixa", area: "core", sub: "Oblíquo", prop: 0.968,
    nome: "Rotação de tronco na polia baixa",
    outros: ["lenhador polia baixa", "lenhador invertido", "woodchop polia baixa"],
    obs: "Polia embaixo, de lado para a torre e pés bem afastados. Com os braços quase esticados, suba na diagonal até acima do ombro oposto, girando o tronco. Volte devagar. Faça os dois lados.",
  },
  {
    id: "flexao-lateral-halter", area: "core", sub: "Oblíquo", prop: 0.72,
    nome: "Flexão lateral com halter",
    outros: ["flexão lateral", "inclinação lateral com halter", "flexão lateral de tronco"],
    obs: "Halter em uma das mãos e a outra na cintura. Desça o tronco para o lado do halter, sem girar. Suba até passar um pouco do centro, usando a lateral do abdômen. Faça os dois lados.",
  },
];
