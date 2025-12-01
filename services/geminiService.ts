import { GoogleGenAI, Type } from "@google/genai";
import { AIAnalysisResult } from "../types";

// Initialize Gemini Client
// IMPORTANT: The API key is assumed to be in process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

export const analyzeCatPhoto = async (base64Image: string): Promise<AIAnalysisResult> => {
  try {
    const model = 'gemini-2.5-flash';
    
    // We want a JSON response describing the cat and quality
    const schema = {
      type: Type.OBJECT,
      properties: {
        isCat: { type: Type.BOOLEAN, description: "Is there a cat in the image?" },
        quality: { type: Type.STRING, enum: ["high", "low"], description: "Is the image clear enough to identify markings? Returns 'low' if blurry, too dark, or too far." },
        features: { 
          type: Type.ARRAY, 
          items: { type: Type.STRING },
          description: "List of visual features (e.g., 'calico', 'tipped ear', 'black nose', 'green eyes', 'short tail')." 
        },
        message: { type: Type.STRING, description: "A short friendly message about the analysis result." }
      },
      required: ["isCat", "quality", "features", "message"]
    };

    const response = await ai.models.generateContent({
      model: model,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg",
              data: base64Image
            }
          },
          {
            text: "Analyze this image for a stray cat protection app. Identify if there is a cat, check image quality (resolution/focus), and list key visual features for matching."
          }
        ]
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: schema
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    const result = JSON.parse(text);

    return {
      isCat: result.isCat,
      quality: result.quality as 'high' | 'low',
      features: result.features || [],
      suggestedCatIds: [], // Logic to match IDs will be handled in the frontend component using these features
      message: result.message
    };

  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    return {
      isCat: false,
      quality: 'low',
      features: [],
      suggestedCatIds: [],
      message: "AI解析中にエラーが発生しました。もう一度お試しください。"
    };
  }
};