
import { GoogleGenAI, Type } from "@google/genai";

// Модели согласно спецификации
const FLASH_MODEL = 'gemini-3-flash-preview';
const PRO_MODEL = 'gemini-3-pro-preview';

/**
 * Проверка доступности ключа.
 * В Vite 'process.env.API_KEY' заменяется на строку при сборке.
 */
export const isAiAvailable = (): boolean => {
  // Проверяем само значение, которое подставит Vite
  const key = process.env.API_KEY;
  return !!key && key !== "undefined" && key.length > 10;
};

/**
 * Универсальный метод получения контента от ИИ.
 */
export const generateAiContent = async (prompt: string, modelType: 'flash' | 'pro' = 'flash', config?: any) => {
  const key = process.env.API_KEY;
  if (!key || key === "undefined") {
    throw new Error("API_KEY_MISSING");
  }
  
  const ai = new GoogleGenAI({ apiKey: key });
  const model = modelType === 'pro' ? PRO_MODEL : FLASH_MODEL;
  
  const response = await ai.models.generateContent({
    model: model,
    contents: prompt,
    config: config
  });
  
  return response;
};

export const checkSpelling = async (text: string) => {
  const result = await generateAiContent(
    `Ты корректор RBT.RU. Проверь текст на ошибки: "${text}". Исправь их. Верни JSON: {correctedText: string, errorsFound: boolean, explanation: string}`,
    'flash',
    {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          correctedText: { type: Type.STRING },
          errorsFound: { type: Type.BOOLEAN },
          explanation: { type: Type.STRING }
        },
        required: ["correctedText", "errorsFound", "explanation"]
      }
    }
  );
  return JSON.parse(result.text);
};

export const analyzeResponse = async (objection: string, response: string) => {
  const result = await generateAiContent(
    `Разбери ответ продавца на возражение клиента. Возражение: "${objection}". Ответ: "${response}". Оцени по 10-бальной шкале. Верни JSON.`,
    'flash',
    {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          persuasiveness: { type: Type.NUMBER },
          politeness: { type: Type.NUMBER },
          logic: { type: Type.NUMBER },
          clientOrientation: { type: Type.NUMBER },
          satisfaction: { type: Type.NUMBER },
          feedback: { type: Type.STRING },
          score: { type: Type.NUMBER }
        },
        required: ["persuasiveness", "politeness", "logic", "clientOrientation", "satisfaction", "feedback", "score"]
      }
    }
  );
  return JSON.parse(result.text);
};

export const simulateClientStep = async (history: any[], mood: string, product: any) => {
  const key = process.env.API_KEY;
  if (!key || key === "undefined") throw new Error("API_KEY_MISSING");
  
  const ai = new GoogleGenAI({ apiKey: key });
  const response = await ai.models.generateContent({
    model: FLASH_MODEL,
    contents: { parts: history.flatMap(h => h.parts) },
    config: {
      systemInstruction: `Ты покупатель в магазине электроники RBT.RU. Товар: ${product.name}. Твое настроение: ${mood}. Общайся естественно, как живой человек.`
    }
  });
  return response.text;
};
