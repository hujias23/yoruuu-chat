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
          "gemini-4-argon": "gemini-4-carbon"
        };
        const cleanModel = String(model).replace(/^models\//, "");
        const resolvedModel = modelMap[cleanModel] || cleanModel;

        const parts = [];
        if (prompt) parts.push({ text: prompt });
        if (image?.data && image?.mimeType) {
          parts.push({ inline_data: { mime_type: image.mimeType, data: image.data } });
        }

        const callGemini = (m) => fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(m)}:generateContent`,
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": env.GEMINI_API_KEY
            },
            body: JSON.stringify({ contents: [{ parts }] })
          }
        );

        const backup = "gemini-3.5-flash-lite";
        let r = await callGemini(resolvedModel);
        let note = "";

        if ((r.status === 429 || r.status === 503) && resolvedModel !== backup) {
          note = `\n\n(${resolvedModel} gagal, kode ${r.status}. Dijawab oleh ${backup}.)`;
          r = await callGemini(backup);
        }

        const json = await r.json();
        if (!r.ok) {
          return Response.json({ error: `[${r.status}] ${json.error?.message || "Gagal memanggil Gemini API."}` }, { status: r.status });
        }

        const reply = json.candidates?.[0]?.content?.parts?.filter(p => !p.thought).map(p => p.text || "").join("") || "(Kosong)";
        return Response.json({ reply: reply + note });
      } catch (err) {
        return Response.json({ error: err.message || "Terjadi kesalahan." }, { status: 500 });
      }
    }

    return env.ASSETS.fetch(request);
  }
};
