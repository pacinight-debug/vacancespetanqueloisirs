// Traduction français → anglais pour l'espace admin (bouton « Traduire en anglais »).
// Utilise Cloudflare Workers AI (binding AI) : gratuit dans la limite quotidienne, aucune clé à créer.

const MODELES = ["@cf/meta/llama-3.3-70b-instruct-fp8-fast", "@cf/mistralai/mistral-small-3.1-24b-instruct", "@cf/meta/llama-3.1-8b-instruct-fp8"];
const CONSIGNE = `You translate French website texts into natural British English for "Vacances Pétanque Loisirs", an association organising petanque holidays and tournaments at Hotel Don Angel in Santa Susanna (Spain).
Rules:
- Output ONLY the English translation, nothing else (no quotes, no notes, no "Here is").
- Keep exactly the same Markdown formatting, line breaks, bullet points, emojis, numbers, prices, times and dates.
- Markdown tables: keep every line, every "|" separator and the "|---|---:|" line exactly as they are; only translate the words inside the cells.
- Keep proper names unchanged: Vacances Pétanque Loisirs, Don Angel, Santa Susanna, Costa Brava, Bol d'Or, club and competition names.
- "pétanque" becomes "petanque"; "doublette / triplette / tête-à-tête" become "doubles / triples / singles"; "séjour" becomes "holiday"; "mêlée" stays "mêlée".
- Use a warm, friendly tone.`;

function texte(r) {
  if (!r) return "";
  if (typeof r === "string") return r;
  if (typeof r.response === "string") return r.response;
  if (r.choices && r.choices[0]) return (r.choices[0].message && r.choices[0].message.content) || r.choices[0].text || "";
  if (typeof r.translated_text === "string") return r.translated_text;
  return "";
}

async function traduireUn(env, fr) {
  const src = String(fr || "").slice(0, 6000);
  if (!src.trim()) return "";
  for (const m of MODELES) {
    try {
      const r = await env.AI.run(m, { messages: [{ role: "system", content: CONSIGNE }, { role: "user", content: src }], temperature: 0.2, max_tokens: 2048 });
      const t = texte(r).trim().replace(/^["«]\s*|\s*["»]$/g, "");
      if (t) return t;
    } catch (e) { console.log("traduction", m, String(e).slice(0, 200)); }
  }
  // Dernier recours : modèle de traduction simple (sans mise en forme garantie)
  const r = await env.AI.run("@cf/meta/m2m100-1.2b", { text: src, source_lang: "french", target_lang: "english" });
  return texte(r).trim();
}

export async function traduire(request, env) {
  const json = (o, s = 200) => new Response(JSON.stringify(o), { status: s, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
  if (!env.AI) return json({ error: "Le service de traduction n'est pas branché (binding AI)." }, 503);
  let b;
  try { b = await request.json(); } catch { return json({ error: "Requête invalide" }, 400); }
  const textes = (Array.isArray(b.textes) ? b.textes : []).slice(0, 80).map((t) => String(t || ""));
  const out = new Array(textes.length).fill("");
  let i = 0;
  const worker = async () => { while (i < textes.length) { const k = i++; try { out[k] = await traduireUn(env, textes[k]); } catch (e) { out[k] = null; } } };
  await Promise.all([worker(), worker(), worker(), worker()]);
  return json({ traductions: out });
}
