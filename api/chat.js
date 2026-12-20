import { GoogleGenAI } from "@google/genai";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  try {
    const { message } = req.body || {};

    if (!message || typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "الرجاء إدخال سؤال أو رسالة." });
    }

    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents: message.trim(),
      config: {
        systemInstruction:
          "أنت مساعد تعليمي ذكي لطلاب توجيهي فلسطين. أجب باللغة العربية بوضوح وخطوات مرتبة.",
      },
    });

    return res.status(200).json({ reply: response.text });
  } catch (error) {
    console.error("Gemini API error:", error);
    return res.status(500).json({ error: "حدث خطأ أثناء الاتصال بالنموذج." });
  }
}
