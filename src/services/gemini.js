import { GoogleGenerativeAI } from "@google/generative-ai";

const STORAGE_KEY = 'dexpdf_gemini_api_key';
const MODEL_STORAGE_KEY = 'dexpdf_gemini_model';

export const AI_MODELS = [
    { id: 'gemini-2.5-flash-lite', label: 'Fast (Flash-Lite)', desc: 'Fastest responses' },
    { id: 'gemini-2.5-flash', label: 'Balanced (2.5 Flash)', desc: 'Best speed/quality tradeoff' },
    { id: 'gemini-2.5-pro', label: 'Accurate (2.5 Pro)', desc: 'Deepest reasoning, slower' },
];
export const DEFAULT_AI_MODEL = 'gemini-2.5-flash';

export const getStoredAiModel = () => {
    if (typeof window === 'undefined') return DEFAULT_AI_MODEL;
    try {
        const saved = localStorage.getItem(MODEL_STORAGE_KEY);
        return AI_MODELS.some(m => m.id === saved) ? saved : DEFAULT_AI_MODEL;
    } catch {
        return DEFAULT_AI_MODEL;
    }
};

export const setStoredAiModel = (modelId) => {
    if (typeof window === 'undefined') return;
    try {
        if (AI_MODELS.some(m => m.id === modelId)) localStorage.setItem(MODEL_STORAGE_KEY, modelId);
    } catch {
        // Storage unavailable (private mode) - preference simply won't persist.
    }
};

export const getStoredApiKey = () => {
    if (typeof window === 'undefined') return null;
    const legacyKey = localStorage.getItem(STORAGE_KEY);
    if (legacyKey) {
        sessionStorage.setItem(STORAGE_KEY, legacyKey);
        localStorage.removeItem(STORAGE_KEY);
    }
    return sessionStorage.getItem(STORAGE_KEY);
};

export const setStoredApiKey = (key) => {
    if (typeof window === 'undefined') return;
    if (key) sessionStorage.setItem(STORAGE_KEY, key);
    else sessionStorage.removeItem(STORAGE_KEY);
};

export const removeStoredApiKey = () => {
    if (typeof window === 'undefined') return;
    sessionStorage.removeItem(STORAGE_KEY);
};

export const initializeGemini = (apiKey) => {
    if (!apiKey) throw new Error("API Key is required");
    return new GoogleGenerativeAI(apiKey);
};

function isModelUnavailable(error) {
    const message = error?.message || '';
    return /404|not found|NOT_FOUND|is not supported/i.test(message);
}

// Calls the requested (or stored) model; if that model is unavailable for
// the user's key/region, transparently retries with the balanced default.
async function callGemini(apiKey, prompt, modelName, { json = false, temperature } = {}) {
    const requested = modelName || getStoredAiModel();
    const attempt = (model) => {
        const genAI = initializeGemini(apiKey);
        const generationConfig = {};
        if (json) generationConfig.responseMimeType = "application/json";
        if (typeof temperature === 'number') generationConfig.temperature = temperature;
        const generativeModel = genAI.getGenerativeModel({
            model,
            ...(Object.keys(generationConfig).length ? { generationConfig } : {}),
        });
        return generativeModel.generateContent(prompt);
    };

    try {
        const result = await attempt(requested);
        return (await result.response).text();
    } catch (error) {
        if (requested !== DEFAULT_AI_MODEL && isModelUnavailable(error)) {
            console.warn(`Gemini model "${requested}" unavailable, falling back to ${DEFAULT_AI_MODEL}:`, error?.message);
            const result = await attempt(DEFAULT_AI_MODEL);
            return (await result.response).text();
        }
        throw error;
    }
}

// Strict BYOK: requests go directly from the browser to Google with the
// user's own key. No server proxy — document text never touches our backend.
export const generateContent = async (apiKey, prompt, modelName) => {
    if (!apiKey) throw new Error("API Key is required");
    try {
        return await callGemini(apiKey, prompt, modelName);
    } catch (error) {
        console.error("Gemini API Error:", error);
        throw error;
    }
};

export const generateJSON = async (apiKey, prompt, modelName) => {
    if (!apiKey) throw new Error("API Key is required");
    try {
        const text = await callGemini(apiKey, prompt, modelName, { json: true });
        return JSON.parse(text);
    } catch (error) {
        console.error("Gemini API JSON Error:", error);
        throw error;
    }
};
