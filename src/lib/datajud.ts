/**
 * Cliente da API pública do DataJud (CNJ)
 * Resolução CNJ 331/2020 — cobre todos os tribunais brasileiros
 * Documentação: https://datajud-wiki.cnj.jus.br/
 */

const DATAJUD_BASE = "https://api-publica.datajud.cnj.jus.br";
const DATAJUD_KEY  = "APIKey cDZHYzlZa0JadVREZDJCendFbGthbU9B";

// Mapa de tribunal → índice DataJud
const TRIBUNAL_INDEX: Record<string, string> = {
  // Tribunais do Trabalho (TRT)
  TRT1:  "api_publica_trt1",
  TRT2:  "api_publica_trt2",
  TRT3:  "api_publica_trt3",
  TRT4:  "api_publica_trt4",
  TRT5:  "api_publica_trt5",
  TRT6:  "api_publica_trt6",
  TRT7:  "api_publica_trt7",
  TRT8:  "api_publica_trt8",
  TRT9:  "api_publica_trt9",
  TRT10: "api_publica_trt10",
  TRT11: "api_publica_trt11",
  TRT12: "api_publica_trt12",
  TRT13: "api_publica_trt13",
  TRT14: "api_publica_trt14",
  TRT15: "api_publica_trt15",
  TRT16: "api_publica_trt16",
  TRT17: "api_publica_trt17",
  TRT18: "api_publica_trt18",
  TRT19: "api_publica_trt19",
  TRT20: "api_publica_trt20",
  TRT21: "api_publica_trt21",
  TRT22: "api_publica_trt22",
  TRT23: "api_publica_trt23",
  TRT24: "api_publica_trt24",
  // Tribunais Estaduais
  TJSP:  "api_publica_tjsp",
  TJRJ:  "api_publica_tjrj",
  TJMG:  "api_publica_tjmg",
  TJRS:  "api_publica_tjrs",
  TJPR:  "api_publica_tjpr",
  TJSC:  "api_publica_tjsc",
  TJBA:  "api_publica_tjba",
  TJCE:  "api_publica_tjce",
  TJGO:  "api_publica_tjgo",
  TJMT:  "api_publica_tjmt",
  TJMS:  "api_publica_tjms",
  TJPE:  "api_publica_tjpe",
  TJAM:  "api_publica_tjam",
  TJPA:  "api_publica_tjpa",
  TJES:  "api_publica_tjes",
  TJDF:  "api_publica_tjdft",
  // Tribunais Federais
  TRF1:  "api_publica_trf1",
  TRF2:  "api_publica_trf2",
  TRF3:  "api_publica_trf3",
  TRF4:  "api_publica_trf4",
  TRF5:  "api_publica_trf5",
  TRF6:  "api_publica_trf6",
  // Superiores
  STJ:   "api_publica_stj",
  STF:   "api_publica_stf",
  TST:   "api_publica_tst",
  TSE:   "api_publica_tse",
  STM:   "api_publica_stm",
};

export type MovimentacaoDataJud = {
  codigo: number;
  nome: string;
  dataHora: string;
  complementosTabelados?: { codigo: number; nome: string; valor: string }[];
};

export type ProcessoDataJud = {
  id: string;
  numeroProcesso: string;
  tribunal: string;
  dataAjuizamento: string | null;
  classe: { codigo: number; nome: string } | null;
  assuntos: { codigo: number; nome: string }[];
  movimentos: MovimentacaoDataJud[];
  orgaoJulgador: { codigo: number; nome: string; codigoMunicipioIBGE: number } | null;
  grau: string | null;
  partes?: { nome: string; tipo: string; advogados?: { nome: string; oab: string }[] }[];
};

/** Detecta o índice correto a partir do número CNJ (campo 5 = código do tribunal) */
export function detectarTribunal(numero: string): string | null {
  // Formato CNJ: NNNNNNN-DD.AAAA.J.TT.OOOO
  const m = numero.replace(/\s/g, "").match(/^\d{7}-\d{2}\.\d{4}\.(\d)\.(\d{2})\.\d{4}$/);
  if (!m) return null;

  const j  = m[1]; // segmento de justiça: 1=STF,2=CNJ,3=JF,4=JE,5=JT,6=JM,7=JE,8=JM,9=JE
  const tt = m[2]; // código do tribunal

  if (j === "5") {
    // Justiça do Trabalho — TRT pelo código
    const num = parseInt(tt, 10);
    if (num >= 1 && num <= 24) return TRIBUNAL_INDEX[`TRT${num}`] ?? null;
  }
  if (j === "4") {
    // Justiça Estadual — pelo código do tribunal
    const estaduais: Record<string, string> = {
      "26": TRIBUNAL_INDEX.TJSP, "19": TRIBUNAL_INDEX.TJRJ,
      "13": TRIBUNAL_INDEX.TJMG, "21": TRIBUNAL_INDEX.TJRS,
      "16": TRIBUNAL_INDEX.TJPR, "24": TRIBUNAL_INDEX.TJSC,
      "05": TRIBUNAL_INDEX.TJBA, "06": TRIBUNAL_INDEX.TJCE,
    };
    return estaduais[tt] ?? null;
  }
  if (j === "3") {
    // Justiça Federal — TRF pelo código
    const trfs: Record<string, string> = {
      "01": TRIBUNAL_INDEX.TRF1, "02": TRIBUNAL_INDEX.TRF2,
      "03": TRIBUNAL_INDEX.TRF3, "04": TRIBUNAL_INDEX.TRF4,
      "05": TRIBUNAL_INDEX.TRF5, "06": TRIBUNAL_INDEX.TRF6,
    };
    return trfs[tt] ?? null;
  }

  return null;
}

/** Consulta um processo pelo número CNJ. Detecta o tribunal automaticamente. */
export async function consultarProcesso(
  numero: string,
  indiceOverride?: string
): Promise<ProcessoDataJud | null> {
  const indice = indiceOverride ?? detectarTribunal(numero);
  if (!indice) return null;

  const numLimpo = numero.replace(/\s/g, "");

  try {
    const res = await fetch(`${DATAJUD_BASE}/${indice}/_search`, {
      method: "POST",
      headers: {
        "Authorization": DATAJUD_KEY,
        "Content-Type":  "application/json",
      },
      body: JSON.stringify({
        query: { match: { numeroProcesso: numLimpo } },
        size: 1,
      }),
      next: { revalidate: 0 },
    });

    if (!res.ok) return null;

    const data = await res.json();
    const hits = data?.hits?.hits ?? [];
    if (hits.length === 0) return null;

    return hits[0]._source as ProcessoDataJud;
  } catch {
    return null;
  }
}

/** Busca as últimas movimentações de um processo (para atualização incremental) */
export async function buscarMovimentacoes(
  numero: string,
  aPartirDe?: Date,
  indiceOverride?: string
): Promise<MovimentacaoDataJud[]> {
  const processo = await consultarProcesso(numero, indiceOverride);
  if (!processo) return [];

  if (!aPartirDe) return processo.movimentos ?? [];

  return (processo.movimentos ?? []).filter(
    (m) => new Date(m.dataHora) > aPartirDe
  );
}

/** Retorna o índice DataJud a partir do nome do tribunal em texto livre */
export function resolverIndicePorNome(nome: string): string | null {
  const n = nome.toUpperCase().replace(/[^A-Z0-9]/g, "");
  for (const [key, val] of Object.entries(TRIBUNAL_INDEX)) {
    if (n.includes(key)) return val;
  }
  return null;
}
