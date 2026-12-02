"use client";

import { useState } from "react";
import Link from "next/link";
import { Scale, Loader2, AlertCircle, CheckCircle2, ArrowLeft } from "lucide-react";

export default function EsqueciSenhaPage() {
  const [email, setEmail]       = useState("");
  const [loading, setLoading]   = useState(false);
  const [enviado, setEnviado]   = useState(false);
  const [erro, setErro]         = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setErro("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/esqueci-senha", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ email: email.trim() }),
      });

      if (!res.ok) {
        const data = await res.json();
        setErro(data.error ?? "Erro ao processar solicitação");
        return;
      }

      setEnviado(true);
    } catch {
      setErro("Erro de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#060d1a] flex items-center justify-center px-4">
      <div className="w-full max-w-sm">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="w-14 h-14 rounded-2xl bg-[#c9a84c]/10 border border-[#c9a84c]/30 flex items-center justify-center mx-auto mb-4">
            <Scale size={24} className="text-[#c9a84c]" />
          </div>
          <h1 className="text-xl font-bold text-white">Cezaro Costa</h1>
          <p className="text-sm text-white/40 mt-1">Sistema Jurídico — Acesso Restrito</p>
        </div>

        <div className="bg-white/5 border border-white/10 rounded-2xl p-8 backdrop-blur-sm">
          {enviado ? (
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 size={28} className="text-green-400" />
              </div>
              <h2 className="text-base font-semibold text-white mb-2">E-mail enviado!</h2>
              <p className="text-sm text-white/50 leading-relaxed mb-6">
                Se o e-mail <span className="text-white/80 font-medium">{email}</span> estiver cadastrado no sistema, você receberá um link para redefinir sua senha em instantes.
              </p>
              <p className="text-xs text-white/30 mb-6">
                O link é válido por 1 hora. Verifique também a caixa de spam.
              </p>
              <Link
                href="/login"
                className="inline-flex items-center gap-2 text-sm text-[#c9a84c] hover:text-[#d4b85a] transition-colors"
              >
                <ArrowLeft size={14} />
                Voltar ao login
              </Link>
            </div>
          ) : (
            <>
              <h2 className="text-base font-semibold text-white mb-2">Esqueceu sua senha?</h2>
              <p className="text-sm text-white/40 mb-6 leading-relaxed">
                Informe o e-mail cadastrado na sua conta. Enviaremos um link para você criar uma nova senha.
              </p>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-1.5">E-mail</label>
                  <input
                    type="email"
                    value={email}
                    onChange={e => setEmail(e.target.value)}
                    required
                    autoFocus
                    placeholder="seu@email.com"
                    className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-[#c9a84c]/50 focus:ring-2 focus:ring-[#c9a84c]/10 transition-colors"
                  />
                </div>

                {erro && (
                  <div className="flex items-center gap-2 text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2.5">
                    <AlertCircle size={13} className="shrink-0" />
                    {erro}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !email.trim()}
                  className="w-full py-2.5 bg-[#c9a84c] hover:bg-[#d4b85a] text-[#060d1a] font-semibold text-sm rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
                >
                  {loading && <Loader2 size={15} className="animate-spin" />}
                  {loading ? "Enviando..." : "Enviar link de redefinição"}
                </button>
              </form>

              <div className="mt-6 text-center">
                <Link
                  href="/login"
                  className="inline-flex items-center gap-1.5 text-xs text-white/30 hover:text-white/60 transition-colors"
                >
                  <ArrowLeft size={12} />
                  Voltar ao login
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
