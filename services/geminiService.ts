import { GoogleGenAI, Type } from "@google/genai";
import { GEMINI_MODEL, SYSTEM_INSTRUCTION } from "../constants";
import { SongAnalysis } from "../types";

// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    title: { type: Type.STRING },
    artist: { type: Type.STRING },
    key: { type: Type.STRING },
    tempo: { type: Type.STRING },
    timeSignature: { type: Type.STRING },
    capo: { type: Type.STRING },
    mood: { type: Type.STRING },
    genre: { type: Type.STRING },
    strummingPattern: { type: Type.STRING },
    difficulty: { type: Type.STRING, enum: ["Beginner", "Intermediate", "Advanced"] },
    progression: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          sectionName: { type: Type.STRING },
          chords: {
            type: Type.ARRAY,
            items: { type: Type.STRING }
          },
          chordsInC: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
            description: "Chords transposed to the Key of C (or Am) for easy playing/analysis."
          }
        },
        required: ["sectionName", "chords", "chordsInC"]
      }
    }
  },
  required: ["title", "artist", "key", "tempo", "capo", "mood", "genre", "progression", "strummingPattern"]
};

/**
 * Analyzes an audio file converted to base64.
 */
export const analyzeAudioFile = async (
  base64Data: string, 
  mimeType: string
): Promise<SongAnalysis> => {
  try {
    const response = await ai.models.generateContent({
      model: GEMINI_MODEL,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: mimeType,
              data: base64Data
            }
          },
          {
            text: "Analyze this audio track. Provide chords, key, tempo, capo, strumming pattern, mood, genre and transposed chords."
          }
        ]
      },
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        responseMimeType: "application/json",
        responseSchema: responseSchema
      }
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");
    return JSON.parse(text) as SongAnalysis;

  } catch (error) {
    console.error("Gemini Audio Analysis Error:", error);
    throw error;
  }
};
