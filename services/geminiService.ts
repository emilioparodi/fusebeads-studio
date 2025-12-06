import { GoogleGenAI } from "@google/genai";

let aiClient: GoogleGenAI | null = null;

const getAIClient = (): GoogleGenAI => {
  if (!aiClient) {
    aiClient = new GoogleGenAI({ apiKey: process.env.API_KEY });
  }
  return aiClient;
};

export const generatePixelArtImage = async (
  prompt: string,
  aspectRatio: string = "1:1"
): Promise<string> => {
  try {
    const ai = getAIClient();
    // We append "pixel art, fuse bead pattern style, flat design, white background" to ensure 
    // the model produces something that translates well to beads.
    const enhancedPrompt = `${prompt}. pixel art style, fuse bead pattern compatible, flat colors, high contrast, white background.`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            text: enhancedPrompt,
          },
        ],
      },
      config: {
        // We use flash-image for speed and efficiency.
        imageConfig: {
            aspectRatio: aspectRatio,
        }
      }
    });

    // Check response for image data
    const candidates = response.candidates;
    if (candidates && candidates.length > 0) {
      for (const part of candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }

    throw new Error("No image generated.");
  } catch (error) {
    console.error("Error generating image:", error);
    throw error;
  }
};
