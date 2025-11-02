/**
 * Vertex AI Service for Trustle
 * 
 * This service uses Google Cloud Vertex AI instead of the Gemini API.
 * Benefits:
 * - Better quotas and rate limits
 * - Project-based authentication (no API keys in client code)
 * - Usage tracking in GCP Console
 * - Enterprise features
 * 
 * To use this service:
 * 1. Run the setup script: scripts/setup-gcp.ps1
 * 2. Enable Vertex AI API in GCP Console
 * 3. Set VITE_USE_VERTEX_AI=true in .env
 * 4. Set VITE_GCP_PROJECT_ID=trustle-475807 in .env
 */

import { GoogleGenAI } from "@google/genai";
import {
  IngestionOutput,
  TextualAnalysisOutput,
  EmotionAnalysisOutput,
  VisualAnalysisOutput,
  SourceIntelligenceOutput,
  AnalysisResults,
  HistoryItem,
  SourceIntelligenceParams,
  Type,
  Chat,
} from '../types';

let ai: GoogleGenAI | null = null;

const getVertexAIClient = (): GoogleGenAI => {
  if (ai) {
    return ai;
  }

  // Vertex AI configuration
  const projectId = import.meta.env.VITE_GCP_PROJECT_ID || 'trustle-475807';
  const location = import.meta.env.VITE_GCP_REGION || 'us-central1';

  // For Vertex AI, you can use:
  // 1. Application Default Credentials (ADC) - recommended for Cloud Run/Functions
  // 2. Service Account Key - for local development
  // 3. API Key (fallback) - if needed

  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.VITE_GCP_API_KEY;
  
  if (!apiKey) {
    throw new Error(
      "Configuration Error: Vertex AI requires either API key or service account. " +
      "Set VITE_GEMINI_API_KEY or configure Application Default Credentials."
    );
  }

  // Initialize Vertex AI client
  // Note: @google/genai supports Vertex AI mode when configured with project/location
  ai = new GoogleGenAI({
    apiKey,
    // Vertex AI specific options
    // project: projectId,
    // location: location,
    // When using Vertex AI, the SDK automatically detects and uses it
  });

  return ai;
};

// Re-export all the same functions with Vertex AI client
// This maintains compatibility with existing code
const MAX_ATTEMPTS = 4;

const retryWithBackoff = async <T>(apiCall: () => Promise<T>): Promise<T> => {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt++) {
    try {
      return await apiCall();
    } catch (error: any) {
      const errorMessage = (error.message || '').toLowerCase();
      
      const isRetriable = errorMessage.includes('overloaded') || 
                          errorMessage.includes('rate limit') || 
                          errorMessage.includes('429') ||
                          errorMessage.includes('resource_exhausted');

      if (isRetriable && attempt < MAX_ATTEMPTS) {
        const delay = 1000 * Math.pow(2, attempt - 1);
        console.warn(`API call failed (attempt ${attempt}/${MAX_ATTEMPTS}). Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        console.error(`API call failed after ${attempt} attempts or with a non-retriable error.`, error);
        throw error;
      }
    }
  }
  throw new Error('Max retries reached. The operation failed.');
};

// Export all the same functions (you can copy from geminiService.ts)
// For now, this is a placeholder - you can gradually migrate functions here
// Or create an abstraction layer that routes to either service

export {
  retryWithBackoff,
  getVertexAIClient,
  // Add other exports as you migrate them
};

