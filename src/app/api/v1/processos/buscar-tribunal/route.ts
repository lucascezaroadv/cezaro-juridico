import { NextRequest, NextResponse } from "next/server";
import { apiAuth } from "@/shared/auth/api-auth";
import { consultarProcesso, detectarTribunal } from "@/lib/datajud";

export async function GET(request: NextRequest) {
  const { error } = await apiAuth();
  if (error) return error;

  const numero = request.nextUrl.searchParams.get("numero")?.trim();
  if (!numero) {
    return NextResponse.json({ error: "Informe o número do processo" }, { status: 400 });
  }

  const indice = detectarTribunal(numero);
  if (!indice) {
    return NextResponse.json(
      { error: "Número de processo inválido ou tribunal não identificado. Verifique o formato CNJ." },
      { status: 422 }
    );
  }

  const processo = await consultarProcesso(numero, indice);
  if (!processo) {
    return NextResponse.json(
      { error: "Processo não encontrado no DataJud. Verifique o número ou tente cadastrar manualmente." },
      { status: 404 }
    );
  }

  // Mapear partes para polo ativo e passivo
  const partes = processo.partes ?? [];
  const poloAtivo = partes
    .filter((p) => ["AUTOR", "RECLAMANTE", "REQUERENTE", "IMPETRANTE", "EXEQUENTE"].includes(p.tipo.toUpperCase()))
    .map((p) => p.nome)
    .join(" | ");
  const poloPassivo = partes
    .filter((p) => ["RÉU", "REU", "RECLAMADO", "REQUERIDO", "IMPETRADO", "EXECUTADO"].includes(p.tipo.toUpperCase()))
    .map((p) => p.nome)
    .join(" | ");

  // Extrair assunto principal
  const assunto = processo.assuntos?.[0]?.nome ?? null;

  // Extrair vara e comarca do orgão julgador
  const orgao = processo.orgaoJulgador?.nome ?? null;

  return NextResponse.json({
    tribunal:         indice.replace("api_publica_", "").toUpperCase(),
    vara:             orgao,
    comarca:          null,
    assunto,
    classe:           processo.classe?.nome ?? null,
    dataDistribuicao: processo.dataAjuizamento
      ? processo.dataAjuizamento.slice(0, 10)
      : null,
    poloAtivo:        poloAtivo || null,
    poloPassivo:      poloPassivo || null,
    grau:             processo.grau,
    totalMovimentos:  processo.movimentos?.length ?? 0,
  });
}
