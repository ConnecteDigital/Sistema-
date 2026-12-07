"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { enviarModeloConversa } from "../actions";

type Modelo = { nome: string; idioma: string; corpo: string; parametros: number };

/** Fora da janela de 24h: escolher um modelo aprovado e enviar (custo de mensagem de modelo). */
export function EnviarModelo({ telefone, modelos }: { telefone: string; modelos: Modelo[] }) {
  const router = useRouter();
  const [nome, setNome] = useState(modelos[0]?.nome ?? "");
  const [params, setParams] = useState<string[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; msg: string } | null>(null);
  const [enviando, iniciar] = useTransition();
  const m = modelos.find((x) => x.nome === nome);
  if (!modelos.length) return <p className="text-xs text-suave">Fora da janela de 24h e nenhum modelo aprovado ainda: crie um em Disparos → Modelos e teste.</p>;
  const previa = (m?.corpo ?? "").replace(/\{\{(\d+)\}\}/g, (_, n) => params[Number(n) - 1] || `[${n}]`);
  return (
    <div className="space-y-2 text-sm">
      <p className="text-xs text-suave">
        Fora da janela de 24h: a Meta só permite <strong>modelo aprovado</strong> (mensagem paga). Quando a pessoa responder, a conversa abre de novo e você responde texto livre.
      </p>
      <div className="flex flex-wrap items-center gap-2">
        <select value={nome} onChange={(e) => { setNome(e.target.value); setParams([]); }} className="campo py-1.5 text-sm">
          {modelos.map((x) => <option key={x.nome + x.idioma} value={x.nome}>{x.nome}</option>)}
        </select>
        {m && Array.from({ length: m.parametros }, (_, i) => (
          <input key={i} value={params[i] ?? ""} placeholder={`{{${i + 1}}}`} className="campo w-40 py-1.5 text-sm"
            onChange={(e) => setParams((p) => { const n = [...p]; n[i] = e.target.value; return n; })} />
        ))}
        <button disabled={enviando || !m || (m.parametros > 0 && params.filter(Boolean).length < m.parametros)} className="botao py-1.5"
          onClick={() => iniciar(async () => {
            const r = await enviarModeloConversa(telefone, m!.nome, m!.idioma, params.slice(0, m!.parametros), previa);
            setMsg(r); if (r.ok) router.refresh();
          })}>
          {enviando ? "Enviando…" : "Enviar modelo"}
        </button>
      </div>
      {m && <p className="rounded bg-green-50 px-2 py-1 text-xs">{previa}</p>}
      {msg && <p className={`text-xs ${msg.ok ? "text-green-700" : "text-red-600"}`}>{msg.msg}</p>}
    </div>
  );
}
