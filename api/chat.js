import { GoogleGenAI } from "@google/genai";

const MAX_MESSAGES = 40;
const MAX_CHARS = 8000;

function buildContents(body) {
  const { messages, message } = body || {};

  if (Array.isArray(messages)) {
    const contents = messages
      .slice(-MAX_MESSAGES)
      .map((m) => ({
        role: m && m.role === "model" ? "model" : "user",
        text: typeof (m && m.text) === "string" ? m.text.slice(0, MAX_CHARS) : "",
      }))
      .filter((m) => m.text.trim())
      .map((m) => ({ role: m.role, parts: [{ text: m.text }] }));

    // The conversation must start with the user's turn.
    while (contents.length && contents[0].role === "model") contents.shift();

    return contents.length ? contents : null;
  }

  if (typeof message === "string" && message.trim()) {
    return message.trim();
  }

  return null;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const contents = buildContents(req.body);

    if (!contents) {
      return res.status(400).json({ error: "الرجاء إدخال سؤال أو رسالة." });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents,
      config: {
        systemInstruction:
          "جاوب مباشرة وبشكل طبيعي. لا تنهِ ردودك بعبارات مثل «كيف يمكنني مساعدتك؟» أو «هل تحتاج شيئاً آخر؟» أو أي عرض مساعدة في آخر الرد.",
      },
    });

    return res.status(200).json({ reply: response.text });
  } catch (error) {
    console.error("Gemini API error:", error);
    return res.status(500).json({ error: "حدث خطأ أثناء الاتصال بالنموذج." });
  }
}
