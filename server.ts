import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import OpenAI from "openai";
import dotenv from "dotenv";

dotenv.config();

const openai = new OpenAI({
  baseURL: "https://openrouter.ai/api/v1",
  apiKey: process.env.OPENROUTER_API_KEY || process.env.GEMINI_API_KEY || "",
  defaultHeaders: {
    "HTTP-Referer": "https://ais-dev.run.app", // Optional, for OpenRouter rankings
    "X-Title": "Lumina Study AI", // Optional, for OpenRouter rankings
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '50mb' }));

  // API routes
  app.post("/api/ai/study-materials", async (req, res) => {
    const { content, type } = req.body;
    try {
      const response = await openai.chat.completions.create({
        model: "google/gemini-2.0-flash-001", // High performance, low cost via OpenRouter
        messages: [
          {
            role: "user",
            content: `Analyze the following ${type === 'pdf' ? 'lecture notes' : 'video transcript/content'}:
            
            ${content}
            
            Perform the following tasks:
            1. Generate a comprehensive set of notes in Markdown format.
            2. Extract at least 5-10 high-quality Q&A pairs for flashcards.
            3. Create a Mermaid.js flowchart representing the logical flow of the concepts. Use 'graph TD' syntax. Ensure all node labels are enclosed in double quotes if they contain special characters. Avoid complex syntax that might break.
            4. Suggest 5 related YouTube video topics (just titles) that would help understand this better.
            
            Return the response in JSON format. Use the following structure:
            {
              "notes": "string",
              "flashcards": [{"question": "string", "answer": "string"}],
              "flowchartData": "graph TD\n  A[\"Node A\"] --> B[\"Node B\"]",
              "relatedVideos": [{"title": "string", "searchQuery": "string"}]
            }`
          }
        ],
        response_format: { type: "json_object" }
      });

      const result = JSON.parse(response.choices[0].message.content || "{}");
      res.json(result);
    } catch (error: any) {
      console.error("OpenRouter Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/ai/chat", async (req, res) => {
    const { notes, history, message } = req.body;
    try {
      const response = await openai.chat.completions.create({
        model: "google/gemini-2.0-flash-001",
        messages: [
          {
            role: "system",
            content: `You are a helpful study assistant. Use the following notes as your primary reference to answer the user's questions. If the answer isn't in the notes, use your general knowledge but mention it's not in the provided material.
            
            NOTES:
            ${notes}`
          },
          ...history.map((m: any) => ({
            role: m.role === 'user' ? 'user' : 'assistant',
            content: m.text
          })),
          { role: "user", content: message }
        ]
      });

      res.json({ text: response.choices[0].message.content });
    } catch (error: any) {
      console.error("OpenRouter Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
