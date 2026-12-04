"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/supabase";
import { criptografar, descriptografar } from "@/lib/crypto";
import { buscarLocais, consultarConta } from "@/lib/serpapi";

export type Resultado = { ok: boolean; msg: string } | null;

async function atualizarCreditos(id: number, chaveCifrada: string) {
  try {
    const c = await consultarConta(descriptografar(chaveCifrada));
    await db().from("serp_keys").update({
      creditos_restantes: c.creditosRestantes, buscas_por_mes: c.buscasPorMes, uso_mes: c.usoMes,
      limite_por_hora: c.limitePorHora, plano: c.plano, erro: null, verificada_em: new Date().toISOString(),
    }).eq("id", id);
    return null;
  } catch (e) {
    const erro = e instanceof Error ? e.message : String(e);
    await db().from("serp_keys").update({ erro, verificada_em: new Date().toISOString() }).eq("id", id);
    return erro;
  }
}

export async function adicionarChave(_: Resultado, form: FormData): Promise<Resultado> {
  const apelido = String(form.get("apelido") ?? "").trim();
  const chave = String(form.get("chave") ?? "").trim();
  if (!apelido || !chave) return { ok: false, msg: "Preencha o apelido e a chave." };
  if (!/^[A-Za-z0-9]{20,}$/.test(chave)) return { ok: false, msg: "Isso não parece uma chave da SerpApi." };

  // Testa a chave antes de salvar (grátis)
  let conta;
  try { conta = await consultarConta(chave); }
  catch (e) { return { ok: false, msg: "A SerpApi recusou a chave: " + (e instanceof Error ? e.message : e) }; }

  const { error } = await db().from("serp_keys").insert({
    apelido, chave_criptografada: criptografar(chave), chave_final: chave.slice(-4),
    creditos_restantes: conta.creditosRestantes, buscas_por_mes: conta.buscasPorMes, uso_mes: conta.usoMes,
    limite_por_hora: conta.limitePorHora, plano: conta.plano, verificada_em: new Date().toISOString(),
  });
  if (error) return { ok: false, msg: "Erro ao salvar: " + error.message };
  revalidatePath("/configuracoes");
  revalidatePath("/");
  return { ok: true, msg: `Chave "${apelido}" salva: ${conta.creditosRestantes ?? "?"} créditos.` };
}

export async function atualizarTodosCreditos(): Promise<void> {
  const { data } = await db().from("serp_keys").select("id, chave_criptografada").eq("ativa", true);
  await Promise.all((data ?? []).map((k) => atualizarCreditos(k.id, k.chave_criptografada)));
  revalidatePath("/configuracoes");
  revalidatePath("/");
}

export async function alternarChave(form: FormData): Promise<void> {
  const id = Number(form.get("id"));
  const ativa = form.get("ativa") === "true";
  await db().from("serp_keys").update({ ativa: !ativa }).eq("id", id);
  revalidatePath("/configuracoes");
}

export async function excluirChave(form: FormData): Promise<void> {
  await db().from("serp_keys").delete().eq("id", Number(form.get("id")));
  revalidatePath("/configuracoes");
  revalidatePath("/");
}

export async function salvarLimiteTroca(form: FormData): Promise<void> {
  const id = Number(form.get("id"));
  const limite = Math.max(0, Math.min(50, Number(form.get("limite_troca")) || 0));
  await db().from("serp_keys").update({ limite_troca: limite }).eq("id", id);
  revalidatePath("/configuracoes");
}

export async function adicionarPessoa(form: FormData): Promise<void> {
  const nome = String(form.get("nome") ?? "").trim();
  if (nome) await db().from("equipe").upsert({ nome, ativo: true }, { onConflict: "nome" });
  revalidatePath("/configuracoes");
}

export async function removerPessoa(form: FormData): Promise<void> {
  // Não apaga (leads podem apontar para a pessoa): só desativa
  await db().from("equipe").update({ ativo: false }).eq("id", Number(form.get("id")));
  revalidatePath("/configuracoes");
}

/**
 * Confere no locations.json (grátis) os pontos ainda não validados, em lotes de 60 por clique.
 * Se o nome exato não existir mas houver um equivalente no mesmo estado
 * (ex.: "Osasco,Osasco,State of Sao Paulo,Brazil"), corrige sozinho.
 */
export async function validarLocais(_: Resultado): Promise<Resultado> {
  const LOTE = 60;
  const { data, error, count } = await db().from("locations")
    .select("id, nome_exibicao, serpapi_canonical, tipo, region_id", { count: "exact" })
    .is("validado_em", null).eq("ativo", true).order("id").limit(LOTE);
  if (error) return { ok: false, msg: error.message };
  if (!data?.length) return { ok: true, msg: "Todos os pontos já estão validados." };

  const problemas: string[] = [];
  const pelaBusca: string[] = [];
  let validos = 0, corrigidos = 0;
  // Cidade-base (validada) do mesmo DDD, para bairros fora do catálogo: pesquisa "serviço + bairro" a partir dela
  const basePorRegiao = new Map<number, string | null>();
  async function cidadeBase(regionId: number): Promise<string | null> {
    if (basePorRegiao.has(regionId)) return basePorRegiao.get(regionId)!;
    const { data: reg } = await db().from("regions").select("ddd").eq("id", regionId).maybeSingle();
    const { data: regs } = reg ? await db().from("regions").select("id").eq("ddd", reg.ddd) : { data: [] };
    const ids = (regs ?? []).map((r) => r.id as number);
    const { data: cidades } = ids.length ? await db().from("locations").select("serpapi_canonical, camada, region_id")
      .in("region_id", ids).eq("tipo", "City").eq("ativo", true).not("validado_em", "is", null) : { data: [] };
    const ok = (cidades ?? []).filter((c) => !String(c.serpapi_canonical).includes("#"));
    const ordem = (c: { camada: string; region_id: number }) => (c.camada === "minima" ? 0 : 1) + (c.region_id === regionId ? 0 : 0.5);
    const base = ok.sort((a, b) => ordem(a) - ordem(b))[0]?.serpapi_canonical ?? null;
    basePorRegiao.set(regionId, base);
    return base;
  }
  const fila = [...data];
  async function trabalhador() {
    for (let l = fila.shift(); l; l = fila.shift()) {
      try {
        const partes = l.serpapi_canonical.split(",");
        const cidade = partes[0];
        const estado = "," + partes.slice(-2).join(",");          // ",State of X,Brazil"
        const achados = await buscarLocais(cidade, 20);
        const agora = new Date().toISOString();
        if (achados.some((a) => a.canonical_name === l.serpapi_canonical)) {
          await db().from("locations").update({ validado_em: agora }).eq("id", l.id);
          validos++;
          continue;
        }
        const equivalentes = achados.filter((a) =>
          a.canonical_name.startsWith(cidade + ",") && a.canonical_name.endsWith(estado));
        // Prefere o mesmo tipo do ponto (bairro continua bairro) e, para bairro do Rio, o da capital
        // (há "Lagoa", "Glória"… em outras cidades do estado).
        const mesmoTipo = equivalentes.filter((a) => a.target_type === l.tipo);
        const candidatos = mesmoTipo.length ? mesmoTipo : equivalentes;
        const escolhido = (l.tipo !== "City" && candidatos.find((a) => a.canonical_name.includes(",Rio de Janeiro,State of Rio de Janeiro,")))
          ?? candidatos.find((a) => a.target_type === "City") ?? candidatos[0];
        if (escolhido) {
          const { error: e } = await db().from("locations")
            .update({ serpapi_canonical: escolhido.canonical_name, validado_em: agora }).eq("id", l.id);
          if (e) problemas.push(`${l.nome_exibicao} (erro ao corrigir: ${e.message})`);
          else corrigidos++;
        } else {
          // Bairro fora do catálogo: pesquisa "serviço + bairro" a partir da cidade (ex.: "desentupidora Leblon" no Rio)
          const base = l.tipo !== "City" ? await cidadeBase(l.region_id) : null;
          if (base) {
            const bairro = l.nome_exibicao.replace(/[()#,]/g, " ").replace(/\s+/g, " ").trim();
            const { error: e } = await db().from("locations").update({
              serpapi_canonical: `${base}#${bairro}`, validado_em: agora, nome_exibicao: `${l.nome_exibicao} (pela busca)`,
            }).eq("id", l.id);
            if (e) problemas.push(`${l.nome_exibicao} (erro: ${e.message})`);
            else pelaBusca.push(l.nome_exibicao);
            continue;
          }
          // Não existe no catálogo: desativa para não gastar crédito com local errado
          await db().from("locations").update({ ativo: false }).eq("id", l.id);
          problemas.push(`${l.nome_exibicao} (não existe na SerpApi — desativado)`);
        }
      } catch (e) {
        problemas.push(`${l.nome_exibicao} (erro: ${e instanceof Error ? e.message : e})`);
      }
    }
  }
  await Promise.all(Array.from({ length: 8 }, trabalhador));
  revalidatePath("/configuracoes");
  const faltam = Math.max(0, (count ?? 0) - data.length);
  return {
    ok: problemas.length === 0,
    msg: `${validos} validados` + (corrigidos ? `, ${corrigidos} corrigidos automaticamente` : "") +
      (pelaBusca.length ? `, ${pelaBusca.length} bairro(s) fora do catálogo do Google ficaram "pela busca" (pesquisa "serviço + bairro" a partir da cidade): ${pelaBusca.join(", ")}` : "") + "." +
      (problemas.length ? ` Com problema: ${problemas.join("; ")}.` : "") +
      (faltam ? ` Faltam ${faltam}: clique de novo.` : ""),
  };
}

export async function adicionarVariacao(form: FormData): Promise<void> {
  const nicheId = Number(form.get("niche_id"));
  const modelo = String(form.get("modelo") ?? "").trim().toLowerCase();
  if (!nicheId || !modelo) return;
  const { count } = await db().from("keyword_templates").select("id", { count: "exact", head: true }).eq("niche_id", nicheId);
  await db().from("keyword_templates").upsert({ niche_id: nicheId, modelo, ordem: count ?? 0 }, { onConflict: "niche_id,modelo" });
  revalidatePath("/configuracoes");
  revalidatePath("/");
}

export async function removerVariacao(form: FormData): Promise<void> {
  await db().from("keyword_templates").delete().eq("id", Number(form.get("id")));
  revalidatePath("/configuracoes");
  revalidatePath("/");
}

export async function adicionarNicho(form: FormData): Promise<void> {
  const nome = String(form.get("nome") ?? "").trim();
  if (!nome) return;
  const { data } = await db().from("niches").upsert({ nome, ordem: 99 }, { onConflict: "nome" }).select("id").single();
  if (data) await db().from("keyword_templates").upsert({ niche_id: data.id, modelo: "{termo}", ordem: 0 }, { onConflict: "niche_id,modelo" });
  revalidatePath("/configuracoes");
  revalidatePath("/");
}

export async function corrigirPlataformasAcao(_: Resultado): Promise<Resultado> {
  const { corrigirPlataformas } = await import("@/lib/manutencao");
  try {
    const r = await corrigirPlataformas();
    if (!r.sites.length && !r.rodadas.length) return { ok: true, msg: "Nada para corrigir: nenhum site de plataforma agrupado." };
    revalidatePath("/leads"); revalidatePath("/rodadas"); revalidatePath("/relatorios");
    return {
      ok: true,
      msg: `Separados ${r.sites.length} sites (${r.sites.slice(0, 8).join(", ")}${r.sites.length > 8 ? "…" : ""}). ` +
        `Rodadas refeitas: ${r.rodadas.map((x) => "#" + x).join(", ")}. Abra cada uma para terminar a verificação dos sites e o CNPJ (grátis).`,
    };
  } catch (e) {
    return { ok: false, msg: e instanceof Error ? e.message : String(e) };
  }
}

export async function atualizarRodadasAntigasAcao(_: Resultado): Promise<Resultado> {
  const { atualizarRodadasAntigas } = await import("@/lib/manutencao");
  try {
    const r = await atualizarRodadasAntigas();
    if (!r.feitas.length) return { ok: true, msg: "Tudo em dia: todas as rodadas já têm a presença por cidade." };
    revalidatePath("/leads"); revalidatePath("/rodadas"); revalidatePath("/relatorios");
    return { ok: true, msg: `Atualizadas: ${r.feitas.map((x) => "#" + x).join(", ")}.` +
      (r.faltam ? ` Faltam ${r.faltam} rodada(s): clique de novo até acabar.` : " Pronto, todas atualizadas.") };
  } catch (e) {
    return { ok: false, msg: e instanceof Error ? e.message : String(e) };
  }
}

export async function reverificarForaDoArAcao(_: Resultado): Promise<Resultado> {
  const { reverificarFalsosForaDoAr } = await import("@/lib/manutencao");
  try {
    const r = await reverificarFalsosForaDoAr();
    if (!r.verificados) return { ok: true, msg: "Nada para reverificar." };
    revalidatePath("/leads"); revalidatePath("/rodadas"); revalidatePath("/relatorios");
    return { ok: true, msg: `Reverificados ${r.verificados} sites: ${r.abriram.length} abrem normalmente; os outros ficaram como "conferir no celular" ou fora do ar comprovado` +
      (r.abriram.length ? ` (${r.abriram.slice(0, 6).join(", ")}${r.abriram.length > 6 ? "…" : ""})` : "") + "." +
      (r.faltam ? ` Faltam ${r.faltam}: clique de novo.` : " Pronto, todos reverificados.") };
  } catch (e) {
    return { ok: false, msg: e instanceof Error ? e.message : String(e) };
  }
}

export async function recalcularPrioridadesAcao(): Promise<{ ok: boolean; msg: string; faltam: number }> {
  const { recalcularPrioridades } = await import("@/lib/manutencao");
  try {
    const r = await recalcularPrioridades();
    if (!r.faltam) { revalidatePath("/leads"); revalidatePath("/rodadas"); revalidatePath("/relatorios"); }
    return { ok: true, msg: r.feitas.length ? `Refeitas: ${r.feitas.map((x) => "#" + x).join(", ")}.` : "Nada para refazer.", faltam: r.faltam };
  } catch (e) {
    return { ok: false, msg: e instanceof Error ? e.message : String(e), faltam: 0 };
  }
}
