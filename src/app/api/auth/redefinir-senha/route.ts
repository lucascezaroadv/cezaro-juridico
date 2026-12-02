import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/shared/database/prisma";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  const { token, novaSenha } = await req.json();

  if (!token || !novaSenha || novaSenha.length < 8) {
    return NextResponse.json(
      { error: "Token inválido ou senha muito curta (mínimo 8 caracteres)" },
      { status: 400 }
    );
  }

  const usuario = await prisma.usuario.findUnique({
    where: { resetToken: token },
    select: { id: true, resetTokenExpiry: true },
  });

  if (!usuario || !usuario.resetTokenExpiry) {
    return NextResponse.json({ error: "Link inválido ou já utilizado." }, { status: 400 });
  }

  if (usuario.resetTokenExpiry < new Date()) {
    return NextResponse.json(
      { error: "Este link expirou. Solicite um novo link de redefinição de senha." },
      { status: 400 }
    );
  }

  const senhaHash = await bcrypt.hash(novaSenha, 12);

  await prisma.usuario.update({
    where: { id: usuario.id },
    data: {
      senhaHash,
      resetToken:       null,
      resetTokenExpiry: null,
    },
  });

  return NextResponse.json({ ok: true });
}
