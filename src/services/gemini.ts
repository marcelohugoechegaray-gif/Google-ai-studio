import { GoogleGenAI, Type } from "@google/genai";
import { DraftItem, Shortage, SupplierItem, Recommendation } from "../types";

const genAI = new GoogleGenAI({ apiKey: (import.meta as any).env.VITE_GEMINI_API_KEY || "" });

export const geminiService = {
  async transcribeShortages(audioBase64: string): Promise<DraftItem[]> {
    const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash",
      contents: [
        {
          inlineData: {
            mimeType: "audio/wav",
            data: audioBase64,
          },
        },
        {
          text: "Extract a list of items and quantities from this audio. Return as a JSON array of objects with 'name' and 'quantity'.",
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              quantity: { type: Type.NUMBER },
            },
            required: ["name", "quantity"],
          },
        },
      },
    });

    return JSON.parse(response.text || "[]");
  },

  async parseShortagesFromText(text: string): Promise<DraftItem[]> {
    const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Interpret this text as a list of missing items for a restaurant. Extract names and quantities. Text: "${text}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              quantity: { type: Type.NUMBER },
            },
            required: ["name", "quantity"],
          },
        },
      },
    });

    return JSON.parse(response.text || "[]");
  },

  async parsePriceListFromText(text: string, supplierName: string): Promise<DraftItem[]> {
    const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Extract a price list from this text for supplier "${supplierName}". Extract product name, price, and unit if available. Text: "${text}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              price: { type: Type.NUMBER },
              unit: { type: Type.STRING },
            },
            required: ["name", "price"],
          },
        },
      },
    });

    return JSON.parse(response.text || "[]");
  },

  async extractCatalogFromMedia(base64: string, mimeType: string): Promise<DraftItem[]> {
    const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash-image",
      contents: {
        parts: [
          { inlineData: { data: base64, mimeType } },
          { text: "Extract all products and their prices from this image. Return as a JSON array of objects with 'name', 'price', and 'unit'." }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              price: { type: Type.NUMBER },
              unit: { type: Type.STRING },
            },
            required: ["name", "price"],
          },
        },
      },
    });

    return JSON.parse(response.text || "[]");
  },

  async analyzeAndMatch(shortages: Shortage[], allItems: (SupplierItem & { supplier_name: string })[]): Promise<Recommendation[]> {
    const shortageList = shortages.map((s, i) => ({ idx: i, name: s.name, quantity: s.quantity }));
    const catalogList = allItems.map((item, i) => ({ idx: i, name: item.name, price: item.price, unit: item.unit || '', supplier: item.supplier_name }));

    const response = await genAI.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `Sos un asistente para una tienda de productos naturales.
Tu tarea es emparejar cada faltante con el ítem más similar del catálogo de proveedores.

IMPORTANTE: Los faltantes están escritos con 2-3 palabras abreviadas o parciales.
Ejemplos de coincidencias válidas: "coco fat" → "Coco médium fat", "semillas chia" → "Mamá Chia", "colageno" → "Colágeno vitamin way".
Usá coincidencia semántica, parcial y fonética. Ignorá mayúsculas, minúsculas y acentos.
Cada palabra del faltante puede ser parte del nombre del ítem del catálogo.

Para CADA faltante devolvé el catalogIdx del ítem más parecido (aunque la coincidencia sea aproximada).
Si no existe ninguna coincidencia razonable, devolvé catalogIdx: -1.

Faltantes: ${JSON.stringify(shortageList)}
Catálogo: ${JSON.stringify(catalogList)}`,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              shortageIdx: { type: Type.NUMBER },
              catalogIdx: { type: Type.NUMBER },
            },
            required: ["shortageIdx", "catalogIdx"],
          },
        },
      },
    });

    console.log("[Gemini raw response]", response.text);
    const pairs = JSON.parse(response.text || "[]");
    console.log("[Gemini pairs]", pairs);
    const recommendations: Recommendation[] = [];

    for (const pair of pairs) {
      const shortage = shortages[pair.shortageIdx];
      const item = allItems[pair.catalogIdx];
      if (!shortage || !item || pair.catalogIdx === -1) continue;
      recommendations.push({
        shortageId: shortage.id,
        shortageName: shortage.name,
        requestedQuantity: shortage.quantity,
        matchedItem: item,
        supplierName: item.supplier_name,
        totalPrice: shortage.quantity * item.price,
        selected: true,
      });
    }

    return recommendations;
  }
};
