/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
*/
import { GoogleGenAI } from "@google/genai";
import type { GenerateContentResponse, Part } from "@google/genai";

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
  throw new Error("API_KEY environment variable is not set");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });


// --- Helper Functions ---

/**
 * Creates a fallback prompt to use when the primary one is blocked.
 * @param style The style/era string (e.g., "1950s" or "Cyberpunk").
 * @returns The fallback prompt string.
 */
function getFallbackPrompt(style: string): string {
    return `Create a photograph of the person in this image styled as ${style}. The image should capture the distinct atmosphere and visual elements of this style. Ensure the final image is clear and authentic to the description.`;
}

/**
 * Processes the Gemini API response, extracting the image or throwing an error if none is found.
 * @param response The response from the generateContent call.
 * @returns A data URL string for the generated image.
 */
function processGeminiResponse(response: GenerateContentResponse): string {
    if (!response.candidates || response.candidates.length === 0) {
        throw new Error("API returned no candidates. The request might have been blocked by safety filters.");
    }

    const candidate = response.candidates[0];
    const imagePartFromResponse = candidate.content?.parts?.find(part => part.inlineData);

    if (imagePartFromResponse?.inlineData) {
        const { mimeType, data } = imagePartFromResponse.inlineData;
        return `data:${mimeType};base64,${data}`;
    }

    const textResponse = response.text;
    // Only log if it's an actual error we can't recover from immediately
    if (!textResponse) {
         console.warn("API returned empty response.");
    }
    throw new Error(`The AI model responded with text instead of an image.`);
}

/**
 * A wrapper for the Gemini API call that includes a retry mechanism for internal server errors.
 * @param parts The array of parts (images and text) for the request payload.
 * @returns The GenerateContentResponse from the API.
 */
async function callGeminiWithRetry(parts: Part[]): Promise<GenerateContentResponse> {
    const maxRetries = 3;
    const initialDelay = 1000;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            return await ai.models.generateContent({
                model: 'gemini-2.5-flash-image',
                contents: { parts },
            });
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
            const isInternalError = errorMessage.includes('"code":500') || errorMessage.includes('INTERNAL') || errorMessage.includes('503');

            if (isInternalError && attempt < maxRetries) {
                const delay = initialDelay * Math.pow(2, attempt - 1);
                console.log(`Gemini API Busy (500/503). Retrying in ${delay}ms...`);
                await new Promise(resolve => setTimeout(resolve, delay));
                continue;
            }
            throw error; // Re-throw if not a retriable error or if max retries are reached.
        }
    }
    throw new Error("Gemini API call failed after all retries.");
}


/**
 * Generates a styled image from source images and a prompt.
 * It includes a fallback mechanism for prompts that might be blocked in certain regions.
 * @param imageDataUrls An array of data URL strings of the source images.
 * @param prompt The prompt to guide the image generation.
 * @returns A promise that resolves to a base64-encoded image data URL of the generated image.
 */
export async function generateStyledImage(imageDataUrls: string[], prompt: string): Promise<string> {
  const parts: Part[] = imageDataUrls.map(url => {
      const match = url.match(/^data:(image\/\w+);base64,(.*)$/);
      if (!match) {
        throw new Error("Invalid image data URL format. Expected 'data:image/...;base64,...'");
      }
      const [, mimeType, base64Data] = match;
      return {
          inlineData: { mimeType, data: base64Data },
      };
  });

    // --- First attempt with the original prompt ---
    try {
        // Explicitly instruct the model to generate an image to avoid text-only responses
        const textPart = { text: `Generate a high-quality, photorealistic image based on the following description: ${prompt} \n\n(Generate a high-quality photorealistic image. Do not describe the image, just generate it.)` };
        const response = await callGeminiWithRetry([...parts, textPart]);
        return processGeminiResponse(response);
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : JSON.stringify(error);
        const isNoImageError = errorMessage.includes("The AI model responded with text instead of an image") || errorMessage.includes("API returned no candidates");

        if (isNoImageError) {
            console.log("Strict prompt filtered. Trying softer fallback prompt...");
            // Fallback prompt that is very explicit but safer
            const fallbackPrompt = "Generate a portrait of the person in the input image, applying the visual style described. Output ONLY the generated image."; 
            
            // --- Second attempt with the fallback prompt ---
            try {
                const fallbackTextPart = { text: fallbackPrompt };
                const fallbackResponse = await callGeminiWithRetry([...parts, fallbackTextPart]);
                return processGeminiResponse(fallbackResponse);
            } catch (fallbackError) {
                console.error("Fallback generation failed.");
                throw new Error("Generation failed. The model may be refusing this specific prompt due to safety filters.");
            }
        } else {
            console.error("Generation failed:", errorMessage);
            throw new Error(`Generation failed: ${errorMessage}`);
        }
    }
}

/**
 * Analyzes an image to estimate age, height, and generate a visual description.
 * @param imageDataUrl The base64 data URL of the image.
 * @returns A promise resolving to the analysis object.
 */
export async function analyzeImageAttributes(imageDataUrl: string): Promise<{ age: number, height: number, description: string }> {
    const match = imageDataUrl.match(/^data:(image\/\w+);base64,(.*)$/);
    if (!match) throw new Error("Invalid image format");
    const [, mimeType, base64Data] = match;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: {
            parts: [
                { inlineData: { mimeType, data: base64Data } },
                { text: "Analyze this image. 1) Estimate the subject's age (number only). 2) Estimate the subject's height in cm (number only, assume average if standing context is missing). 3) Write a detailed visual description of the person (hair, eyes, facial features, clothing, body type) that could be used as a prompt to recreate them. Return JSON: { \"age\": number, \"height\": number, \"description\": string }" }
            ]
        },
        config: {
            responseMimeType: 'application/json'
        }
    });

    try {
        if (!response.text) throw new Error("No response text");
        const json = JSON.parse(response.text);
        return {
            age: json.age || 25,
            height: json.height || 170,
            description: json.description || "A person."
        };
    } catch (e) {
        console.error("Failed to parse analysis JSON", e);
        return { age: 25, height: 170, description: "A detailed portrait of the person." };
    }
}