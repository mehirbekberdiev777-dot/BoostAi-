import "dotenv/config";
import express from "express";
import OpenAI from "openai";
import path from "node:path";
import { fileURLToPath } from "node:url";

const app = express();
const port = process.env.PORT || 3000;
const __dirname = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json({ limit: "1mb" }));
app.use(express.static(path.join(__dirname, "public")));
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});
app.post("/api/chat", async (req, res) => {
  try {
    const { messages } = req.body ?? {};
    if (!Array.isArray(messages) || messages.length === 0) {
      return res.status(400).json({ error: "Добавь сообщение и попробуй снова." });
    }

    const safeMessages = messages
      .filter(m => m && ["user", "assistant"].includes(m.role) && typeof m.content === "string")
      .slice(-20)
      .map(m => ({ role: m.role, content: m.content.slice(0, 8000) }));

    if (!safeMessages.length || safeMessages[safeMessages.length - 1].role !== "user") {
      return res.status(400).json({ error: "Последнее сообщение должно быть от пользователя." });
    }
    if (!process.env.OPENAI_API_KEY) {
      return res.status(503).json({ error: "Сервер ещё не подключён к ИИ. Добавь API-ключ в файл .env." });
    }

    const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
    const response = await client.responses.create({
      model: process.env.OPENAI_MODEL || "gpt-6.2-astra",
      instructions: "Ты BoostAi — дружелюбный, полезный ИИ-помощник. Отвечай ясно, на языке пользователя и безопасно. Если не знаешь ответ, честно скажи об этом.",
      input: safeMessages
    });

    res.json({ reply: response.output_text || "Не удалось получить текстовый ответ." });
  } catch (error) {
    console.error("Chat error:", error?.message || error);
    res.status(500).json({ error: "Не получилось получить ответ. Проверь настройки сервера и попробуй ещё раз." });
  }
});

app.listen(port, () => {
  console.log(`BoostAi запущен: http://localhost:${port}`);
});
