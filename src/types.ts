export type Tipo = "f" | "c" | "a"; // força, core, aeróbico

export type Repet = "nunca" | "semanal" | "quinzenal" | "mensal";

export interface DiaInfo {
  f?: boolean;
  c?: boolean;
  a?: boolean;
  nota?: string;
  /**
   * Exercícios já feitos naquele dia, pelo nome em minúsculas. É marcação do
   * dia (some com ele), não do treino: no dia seguinte a lista começa limpa.
   */
  feitos?: string[];
}

export interface Agendamento {
  id: string;
  texto: string;
  tipos: Tipo[];
  inicio: string; // data ISO (yyyy-mm-dd)
  repet: Repet;
  diasSemana: number[]; // 0=domingo … 6=sábado (semanal/quinzenal)
}

export type Cat =
  | "aerobico"
  | "core"
  | "biceps"
  | "triceps"
  | "ombro"
  | "costas"
  | "peito"
  | "inferiores"
  | "mobilidade"
  | "equilibrio"
  | "combinado";

export interface TreinoSalvo {
  id: string;
  cat: Cat;
  nome: string;
  texto: string;
}

/**
 * Áreas do catálogo de exercícios: as categorias de treino salvo, menos as que
 * não descrevem um exercício — aeróbico e combinado (este agrupa treinos inteiros).
 */
export type AreaEx = Exclude<Cat, "aerobico" | "combinado">;

/** A carga usada num dia, em texto livre: "20 kg", "placa 5", "12 cada lado". */
export interface Anotacao {
  em: string; // data ISO
  carga: string;
}

export interface Exercicio {
  id: string;
  area: AreaEx;
  nome: string;
  obs?: string; // dica de execução, opcional
  /** a anotação de carga mais nova; quem a grava é src/carga.ts, para a de antes não se perder */
  carga?: string;
  cargaEm?: string; // data ISO em que a carga foi anotada
  /** as anotações anteriores a essa, da mais antiga à mais nova, uma por dia */
  historico?: Anotacao[];
  /**
   * Fotos da execução, por referência: o id de cada foto no IndexedDB (ver
   * src/fotos-db.ts). Um data URI aqui é o formato antigo, migrado na abertura.
   * No arquivo de backup as fotos vão embutidas, como data URI.
   */
  fotos?: string[];
  /** id do exercício do app (src/biblioteca-itens.ts) cujas imagens de início e fim ele mostra */
  modelo?: string;
}

export type TemaId = "papel" | "carbono" | "nevoa" | "fita";

/** Cores escolhidas pelo usuário; ausente = usa a cor padrão do tema. */
export type Cores = Partial<Record<Tipo, string>>;

export interface Dados {
  dias: Record<string, DiaInfo>;
  agendamentos: Agendamento[];
  salvos: TreinoSalvo[];
  exercicios: Exercicio[];
  metaAno: number;
  anotacoes: string;
  tema: TemaId;
  cores: Cores;
  /** ids dos exercícios do app já entregues ao catálogo; os que a pessoa excluir não voltam */
  biblioteca?: string[];
  /** ids dos treinos do app já entregues em `salvos` (ver src/treinos-prontos.ts); os que a pessoa excluir não voltam sozinhos */
  prontos?: string[];
  /** os exercícios da pessoa e os do app já viraram uma lista só (acontece uma vez, ver src/biblioteca.ts) */
  unificado?: boolean;
}
