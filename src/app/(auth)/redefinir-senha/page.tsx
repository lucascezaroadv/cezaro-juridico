"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Scale, Loader2, AlertCircle, CheckCircle2, Eye, EyeOff, ShieldAlert } from "lucide-react";

function RedefinirSenhaForm() {
  const router       = useRouter();
  const searchParams = useSearchParams();
  const token        = searchParams.get("token") ?? "";

  const [novaSenha, setNovaSenha]           = useState("");
  const [confirmar, setConfirmar]           = useState("");
  const [verSenha, setVerSenha]             = useState(false);
  const [verConfirmar, setVerConfirmar]     = useState(false);
  const [loading, setLoading]               = useState(false);
  const [concluido, setConcluido]           = useState(false);
  const [erro, setErro]                     = useState("");

  useEffect(() => {
    if (!token) setErro("Link inválido. Solicite um novo link de redefinição.");
  }, [token]);

  const forca = (s: string) => {
    if (s.length < 6)  return { nivel: 0, label: "", cor: "" };
    if (s.length < 8)  return { nivel: 1, label: "Fraca",  cor: "bg-red-500" };
    const temNum  = /\d/.test(s);
    const temMai  = /[A-Z]/.test(s);
    const temEsp  = /[^a-zA-Z0-9]/.test(s);
    const score   = [temNum, temMai, temEsp].filter(Boolean).length;
    if (score <= 1) return { nivel: 2, label: "Razoável", cor: "bg-amber-500" };
    if (score === 2) return { nivel: 3, label: "Boa",     cor: "bg-blue-500"  };
    return              { nivel: 4, label: "Forte",    cor: "bg-green-500" };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErro("");

    if (novaSenha.length < 8) {
      setErro("A senha deve ter pelo menos 8 caracteres.");
      return;
    }
    if (novaSenha !== confirmar) {
      setErro("As senhas não coincidem.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/redefinir-senha", {
        method:  "POST",
        headers: { "Content-Type": "application/json" },
        body:    JSON.stringify({ token, novaSenha }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErro(data.error ?? "Erro ao redefinir senha.");
        return;
      }

      setConcluido(true);
      setTimeout(() => router.push("/login"), 3000);
    } catch {
      setErro("Erro de conexão. Tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const { nivel, label, cor } = forca(novaSenha);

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
          {!token ? (
            <div className="text-center">
              <ShieldAlert size={32} className="text-red-400 mx-auto mb-3" />
              <h2 className="text-base font-semibold text-white mb-2">Link inválido</h2>
              <p className="text-sm text-white/40 mb-6">Este link de redefinição é inválido ou expirou.</p>
              <Link href="/esqueci-senha" className="text-sm text-[#c9a84c] hover:underline">
                Solicitar novo link
              </Link>
            </div>
          ) : concluido ? (
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 size={28} className="text-green-400" />
              </div>
              <h2 className="text-base font-semibold text-white mb-2">Senha redefinida!</h2>
              <p className="text-sm text-white/50 leading-relaxed">
                Sua nova senha foi salva com sucesso. Redirecionando para o login...
              </p>
            </div>
          ) : (
            <>
              <h2 className="text-base font-semibold text-white mb-1">Criar nova senha</h2>
              <p className="text-xs text-white/40 mb-6">Use pelo menos 8 caracteres com letras e números.</p>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Nova senha */}
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-1.5">Nova senha</label>
                  <div className="relative">
                    <input
                      type={verSenha ? "text" : "password"}
                      value={novaSenha}
                      onChange={e => setNovaSenha(e.target.value)}
                      required
                      autoFocus
                      placeholder="••••••••"
                      className="w-full px-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-white text-sm placeholder:text-white/20 focus:outline-none focus:border-[#c9a84c]/50 focus:ring-2 focus:ring-[#c9a84c]/10 transition-colors pr-11"
                    />
                    <button type="button" onClick={() => setVerSenha(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/70">
                      {verSenha ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {/* Indicador de força */}
                  {novaSenha.length > 0 && (
                    <div className="mt-2">
                      <div className="flex gap-1 mb-1">
                        {[1, 2, 3, 4].map(i => (
                          <div key={i} className={`flex-1 h-1 rounded-full transition-colors ${i <= nivel ? cor : "bg-white/10"}`} />
                        ))}
                      </div>
                      {label && <p className={`text-[11px] ${cor.replace("bg-", "text-")}`}>{label}</p>}
                    </div>
                  )}
                </div>

                {/* Confirmar senha */}
                <div>
                  <label className="block text-xs font-medium text-white/50 mb-1.5">Confirmar senha</label>
                  <div className="relative">
                    <input
                      type={verConfirmar ? "text" : "password"}
                      value={confirmar}
                      onChange={e => setConfirmar(e.target.value)}
                      required
                      placeholder="••••••••"
                      className={`w-full px-4 py-2.5 bg-white/5 border rounded-xl text-white text-sm placeholder:text-white/20 focus:outline-none focus:ring-2 transition-colors pr-11 ${
                        confirmar && confirmar !== novaSenha
                          ? "border-red-500/40 focus:ring-red-500/10 focus:border-red-500/50"
                          : "border-white/10 focus:ring-[#c9a84c]/10 focus:border-[#c9a84c]/50"
                      }`}
                    />
                    <button type="button" onClick={() => setVerConfirmar(v => !v)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/70">
                      {verConfirmar ? <EyeOff size={15} /> : <Eye size={15} />}
                    </button>
                  </div>
                  {confirmar && confirmar !== novaSenha && (
                    <p className="text-[11px] text-red-400 mt-1">As senhas não coincidem</p>
                  )}
                </div>

                {erro && (
                  <div className="flex items-center gap-2 text-red-400 text-xs bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2.5">
                    <AlertCircle size={13} className="shrink-0" />
                    {erro}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading || !novaSenha || !confirmar}
                  className="w-full py-2.5 bg-[#c9a84c] hover:bg-[#d4b85a] text-[#060d1a] font-semibold text-sm rounded-xl transition-colors disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
                >
                  {loading && <Loader2 size={15} className="animate-spin" />}
                  {loading ? "Salvando..." : "Salvar nova senha"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function RedefinirSenhaPage() {
  return (
    <Suspense>
      <RedefinirSenhaForm />
    </Suspense>
  );
}
