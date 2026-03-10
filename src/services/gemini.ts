import { GoogleGenAI, Type } from "@google/genai";
import { DraftItem, Shortage, SupplierItem, Recommendation } from "../types";

const genAI = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY || "" });

export const geminiService = {
  async transcribeShortages(audioBase64: string): Promise<DraftItem[]> {
    const response = await genAI.models.generateContent({
      model: "gemini-3-flash-preview",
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
      model: "gemini-3-flash-preview",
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
      model: "gemini-3-flash-preview",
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
    const response = await genAI.models.generateContent({
      model: "gemini-3.1-pro-preview",
      contents: `
        Match the following shortages with the best available items from the suppliers' catalogs based on price and name similarity.
        Shortages: ${JSON.stringify(shortages)}
        Catalog: ${JSON.stringify(allItems)}
        
        Return a JSON array of recommendations. Each recommendation should include:
        - shortageId
        - shortageName
        - requestedQuantity
        - matchedItem (the full item object from the catalog)
        - supplierName
        - totalPrice (requestedQuantity * matchedItem.price)
      `,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              shortageId: { type: Type.STRING },
              shortageName: { type: Type.STRING },
              requestedQuantity: { type: Type.NUMBER },
              matchedItem: { 
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  price: { type: Type.NUMBER },
                  unit: { type: Type.STRING },
                  supplier_id: { type: Type.STRING }
                }
              },
              supplierName: { type: Type.STRING },
              totalPrice: { type: Type.NUMBER },
            },
            required: ["shortageId", "shortageName", "requestedQuantity", "matchedItem", "supplierName", "totalPrice"],
          },
        },
      },
    });

    const recommendations = JSON.parse(response.text || "[]");
    return recommendations.map((r: any) => ({ ...r, selected: true }));
  }
};
