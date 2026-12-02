import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/shared/database/prisma";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  const { email } = await req.json();

  if (!email || typeof email !== "string") {
    return NextResponse.json({ error: "Informe o e-mail" }, { status: 400 });
  }

  const usuario = await prisma.usuario.findUnique({
    where: { email: email.toLowerCase().trim() },
    select: { id: true, nome: true, email: true, ativo: true },
  });

  // Sempre retorna sucesso para não revelar quais e-mails estão cadastrados
  if (!usuario || !usuario.ativo) {
    return NextResponse.json({ ok: true });
  }

  // Gera token seguro com validade de 1 hora
  const token   = crypto.randomBytes(32).toString("hex");
  const expiry  = new Date(Date.now() + 60 * 60 * 1000);

  await prisma.usuario.update({
    where: { id: usuario.id },
    data:  { resetToken: token, resetTokenExpiry: expiry },
  });

  const baseUrl = process.env.NEXTAUTH_URL ?? process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000";

  const link = `${baseUrl}/redefinir-senha?token=${token}`;

  // Envia e-mail via Resend
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    try {
      const { Resend } = await import("resend");
      const resend = new Resend(resendKey);

      await resend.emails.send({
        from:    "Cezaro Costa <noreply@cezarocosta.adv.br>",
        to:      usuario.email,
        subject: "Redefinição de senha — Cezaro Costa Sistema Jurídico",
        html: `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#060d1a;font-family:Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0">
    <tr>
      <td align="center" style="padding:40px 20px;">
        <table width="480" cellpadding="0" cellspacing="0" style="background:#0d1b2a;border-radius:16px;border:1px solid rgba(201,168,76,0.2);overflow:hidden;">
          <tr>
            <td style="padding:32px 40px;text-align:center;background:linear-gradient(135deg,#060d1a,#0d1b2a);">
              <div style="width:56px;height:56px;background:rgba(201,168,76,0.1);border:1px solid rgba(201,168,76,0.3);border-radius:14px;margin:0 auto 16px;display:flex;align-items:center;justify-content:center;">
                <span style="font-size:28px;">⚖️</span>
              </div>
              <h1 style="color:#ffffff;font-size:20px;font-weight:700;margin:0;">Cezaro Costa</h1>
              <p style="color:rgba(255,255,255,0.4);font-size:13px;margin:4px 0 0;">Sistema Jurídico</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px 40px;">
              <h2 style="color:#ffffff;font-size:17px;font-weight:600;margin:0 0 12px;">Olá, ${usuario.nome}</h2>
              <p style="color:rgba(255,255,255,0.6);font-size:14px;line-height:1.6;margin:0 0 24px;">
                Recebemos uma solicitação para redefinir a senha da sua conta. Clique no botão abaixo para criar uma nova senha.
              </p>
              <div style="text-align:center;margin:0 0 24px;">
                <a href="${link}" style="display:inline-block;background:#c9a84c;color:#060d1a;font-weight:700;font-size:14px;text-decoration:none;padding:14px 32px;border-radius:10px;">
                  Redefinir minha senha
                </a>
              </div>
              <p style="color:rgba(255,255,255,0.3);font-size:12px;line-height:1.6;margin:0 0 8px;">
                Este link é válido por <strong style="color:rgba(255,255,255,0.5);">1 hora</strong>. Se você não solicitou a redefinição de senha, ignore este e-mail.
              </p>
              <p style="color:rgba(255,255,255,0.2);font-size:11px;word-break:break-all;margin:0;">
                Ou copie: ${link}
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:20px 40px;border-top:1px solid rgba(255,255,255,0.05);">
              <p style="color:rgba(255,255,255,0.2);font-size:11px;text-align:center;margin:0;">
                Cezaro Costa Advocacia e Consultoria Jurídica · OAB/SP 340.112
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
      });
    } catch (err) {
      console.error("Erro ao enviar e-mail de reset:", err);
      // Não retorna erro para o usuário — o token já foi gerado no banco
    }
  }

  return NextResponse.json({ ok: true });
}
