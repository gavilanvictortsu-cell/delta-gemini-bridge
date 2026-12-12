const express = require("express");
const app = express();
app.use(express.json());

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;

app.post("/chat", async (req, res) => {
  const prompt =
    req.body && (req.body.prompt || req.body.message)
      ? String(req.body.prompt || req.body.message).trim()
      : "";

  if (!prompt) {
    return res.status(400).json({ reply: "Escribe algo primero." });
  }

  if (!GEMINI_API_KEY) {
    return res.status(500).json({ reply: "Falta GEMINI_API_KEY en el servidor." });
  }

  try {
    const systemPrompt = `Eres un asistente dentro de un GUI de Roblox en celular. Responde breve y claro (máximo 2 o 3 líneas).
Si el usuario pide moverse, caminar, saltar o detenerse, añade al final una sola etiqueta:
[ACTION:walk] para caminar continuo
[ACTION:step] para avanzar un poco (12 studs)
[ACTION:jump] para saltar
[ACTION:stop] para detenerse`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(GEMINI_API_KEY)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: `${systemPrompt}\n\nUsuario: ${prompt}` }],
            },
          ],
        }),
      }
    );

    const data = await response.json();

    if (!response.ok) {
      const apiMsg = data?.error?.message || "Error al consultar Gemini.";
      console.error("Error API Gemini:", apiMsg);
      return res.status(response.status).json({ reply: apiMsg });
    }

    let rawText =
      data?.candidates?.[0]?.content?.parts?.[0]?.text || "No pude generar respuesta.";
    let action = null;

    const match = rawText.match(/\[ACTION:(walk|step|jump|stop)\]/i);
    if (match) {
      action = match[1].toLowerCase();
      rawText = rawText.replace(/\[ACTION:(walk|step|jump|stop)\]/gi, "").trim();
    }

    return res.status(200).json({ reply: rawText, action });
  } catch (err) {
    console.error("Error interno:", err);
    return res.status(500).json({ reply: `Error interno del servidor: ${err.message}` });
  }
});

app.get("/", (req, res) => {
  res.send("Puente activo");
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log("Escuchando en puerto", PORT));
