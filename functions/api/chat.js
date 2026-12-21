export async function onRequestPost({ request, env }) {
  try {
    const { prompt, model = "gemini-2.5-flash" } = await request.json();
    if (!env.GEMINI_API_KEY) {
      return Response.json({ error: "GEMINI_API_KEY belum diset di Cloudflare Pages." }, { status: 500 });
    }
    if (!prompt) {
      return Response.json({ error: "Prompt kosong." }, { status: 400 });
    }

    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
    const r = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }]
      })
    });

    const json = await r.json();
    if (!r.ok) {
      return Response.json({ error: json.error?.message || "Gagal memanggil Gemini API." }, { status: r.status });
    }

    const reply = json.candidates?.[0]?.content?.parts?.map(p => p.text || "").join("") || "(Kosong)";
    return Response.json({ reply });
  } catch (err) {
    return Response.json({ error: err.message || "Terjadi kesalahan." }, { status: 500 });
  }
}
