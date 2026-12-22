export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === "/api/chat") {
      if (request.method !== "POST") {
        return Response.json({ error: "Method not allowed" }, { status: 405 });
      }
      try {
        const { prompt = "", model = "gemini-3.5-flash-lite", image } = await request.json();
        if (!env.GEMINI_API_KEY) {
          return Response.json({ error: "GEMINI_API_KEY belum diset di Worker." }, { status: 500 });
        }
        if (!prompt && !image?.data) {
          return Response.json({ error: "Prompt atau gambar kosong." }, { status: 400 });
        }

        const modelMap = {
  "gemini-2.5-flash": "gemini-3.5-flash-lite",
  "gemini-2.5-flash-lite": "gemini-3.5-flash-lite",
  "models/gemini-2.5-flash": "gemini-3.5-flash-lite",
  "models/gemini-2.5-flash-lite": "gemini-3.5-flash-lite",
  "gemini-4-argon": "gemini-4-carbon",
  "models/gemini-4-argon": "gemini-4-carbon",
};
const cleanModel = String(model).replace(/^models\//, "");
const resolvedModel = modelMap[model] || modelMap[cleanModel] || cleanModel;

        const parts = [];
        if (prompt) parts.push({ text: prompt });
        if (image?.data && image?.mimeType) {
          parts.push({
            inline_data: {
              mime_type: image.mimeType,
              data: image.data
            }
          });
        }

        const apiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(resolvedModel)}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
        const r = await fetch(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts }]
          })
        });

        const json = await r.json();
        if (!r.ok) {
          return Response.json({ error: json.error?.message || "Gagal memanggil Gemini API." }, { status: r.status });
        }

        const reply = json.candidates?.[0]?.content?.parts?.filter(p => !p.thought).map(p => p.text || "").join("") || "(Kosong)";
        return Response.json({ reply });
      } catch (err) {
        return Response.json({ error: err.message || "Terjadi kesalahan." }, { status: 500 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
