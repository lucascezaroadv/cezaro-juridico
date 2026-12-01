import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/shared/database/prisma";
import { buscarMovimentacoes, detectarTribunal, resolverIndicePorNome } from "@/lib/datajud";

export const maxDuration = 60;

function autorizarCron(req: NextRequest): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return true;
  return req.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(req: NextRequest) {
  if (!autorizarCron(req)) {
    return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
  }

  // Busca processos ativos com número CNJ válido
  const processos = await prisma.processo.findMany({
    where: {
      status: { in: ["ATIVO", "SUSPENSO"] },
      numero: { not: "" },
    },
    select: {
      id:                    true,
      numero:                true,
      tribunal:              true,
      dataUltimaMovimentacao: true,
    },
    take: 50, // limitar para não exceder timeout do Vercel
  });

  let atualizados = 0;
  let semDados    = 0;
  let erros       = 0;

  for (const proc of processos) {
    try {
      // Detectar índice DataJud pelo número CNJ ou pelo nome do tribunal
      const indice =
        detectarTribunal(proc.numero) ??
        (proc.tribunal ? resolverIndicePorNome(proc.tribunal) : null);

      if (!indice) { semDados++; continue; }

      const movimentacoes = await buscarMovimentacoes(
        proc.numero,
        proc.dataUltimaMovimentacao ?? undefined,
        indice
      );

      if (movimentacoes.length === 0) continue;

      // Importar movimentações novas (evitar duplicatas pelo texto + data)
      const existentes = await prisma.movimentacao.findMany({
        where: { processoId: proc.id },
        select: { descricao: true, data: true },
      });
      const chaves = new Set(
        existentes.map((m) => `${m.descricao}|${m.data.toISOString().slice(0, 10)}`)
      );

      const novas = movimentacoes.filter((m) => {
        const chave = `${m.nome}|${m.dataHora.slice(0, 10)}`;
        return !chaves.has(chave);
      });

      if (novas.length === 0) continue;

      await prisma.$transaction([
        ...novas.map((m) =>
          prisma.movimentacao.create({
            data: {
              processoId:  proc.id,
              descricao:   m.nome,
              data:        new Date(m.dataHora),
              tipo:        "AUTOMATICA",
              origem:      "DATAJUD",
            },
          })
        ),
        prisma.processo.update({
          where: { id: proc.id },
          data: {
            dataUltimaMovimentacao: new Date(
              Math.max(...novas.map((m) => new Date(m.dataHora).getTime()))
            ),
          },
        }),
      ]);

      atualizados++;
    } catch {
      erros++;
    }
  }

  return NextResponse.json({
    ok:          true,
    total:       processos.length,
    atualizados,
    semDados,
    erros,
    executadoEm: new Date().toISOString(),
  });
}
