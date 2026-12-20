
import { GoogleGenAI } from "@google/genai";

const MAX_FILE_SIZE = 3 * 1024 * 1024;

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      error: "Method not allowed",
    });
  }

  try {
    if (!process.env.GEMINI_API_KEY) {
      return res.status(500).json({
        error: "GEMINI_API_KEY is not configured",
      });
    }

    const { messages = [] } = req.body || {};

    if (!Array.isArray(messages)) {
      return res.status(400).json({
        error: "Invalid messages format",
      });
    }

    const contents = [];

    for (const message of messages) {
      if (!message || !["user", "model"].includes(message.role)) {
        continue;
      }

      const parts = [];

      if (Array.isArray(message.parts) && message.parts.length > 0) {
        for (const part of message.parts) {
          if (part.text) {
            parts.push({ text: part.text });
          }

          if (part.inlineData) {
            const data = part.inlineData.data;
            const mimeType = part.inlineData.mimeType;

            if (!data || !mimeType) continue;

            if (
              !mimeType.startsWith("image/") &&
              mimeType !== "application/pdf"
            ) {
              continue;
            }

            const estimatedSize = Math.ceil(data.length * 0.75);

            if (estimatedSize > MAX_FILE_SIZE) {
              return res.status(413).json({
                error: "An attachment exceeds the 3 MB limit",
              });
            }

            parts.push({
              inlineData: {
                mimeType,
                data,
              },
            });
          }
        }
      } else if (message.text) {
        parts.push({ text: message.text });
      }

      if (parts.length > 0) {
        contents.push({
          role: message.role,
          parts,
        });
      }
    }

    if (contents.length === 0) {
      return res.status(400).json({
        error: "No valid messages provided",
      });
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
      contents,
    });

    return res.status(200).json({
      reply: response.text || "لم يتم إنشاء رد.",
    });

  } catch (error) {
    console.error("Gemini API Error:", error);

    return res.status(500).json({
      error: "حدث خطأ أثناء الاتصال بالذكاء الاصطناعي.",
    });
  }
}
