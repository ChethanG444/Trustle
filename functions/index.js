/**
 * Cloud Functions for Trustle
 * 
 * These functions handle AI processing server-side for better security
 * and rate limiting. API keys are stored securely in Cloud Secret Manager.
 * 
 * Deploy with:
 * gcloud functions deploy trustle-analyze --runtime nodejs18 --trigger http --allow-unauthenticated --region us-central1
 */

const functions = require('@google-cloud/functions-framework');
const { GoogleGenAI } = require('@google/genai');
const { Storage } = require('@google-cloud/storage');
const cors = require('cors')({ origin: true });

// Initialize clients
let aiClient = null;
const storage = new Storage();

const getAIClient = () => {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY || process.env.VERTEX_AI_API_KEY;
    if (!apiKey) {
      throw new Error('API key not configured');
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
};

/**
 * HTTP Cloud Function: Analyze Content
 * 
 * POST /analyze-content
 * Body: { url: string, text?: string, imageUrl?: string }
 * 
 * Returns: Analysis results
 */
functions.http('analyzeContent', async (req, res) => {
  return cors(req, res, async () => {
    try {
      const { url, text, imageUrl } = req.body;
      
      if (!url && !text && !imageUrl) {
        return res.status(400).json({ error: 'No content provided' });
      }

      const ai = getAIClient();
      
      // Your analysis logic here
      // This is a template - adapt from geminiService.ts
      
      const result = {
        success: true,
        message: 'Analysis complete',
        // Add your analysis results
      };

      res.status(200).json(result);
    } catch (error) {
      console.error('Error in analyzeContent:', error);
      res.status(500).json({ 
        error: 'Analysis failed', 
        message: error.message 
      });
    }
  });
});

/**
 * HTTP Cloud Function: Upload Media to Cloud Storage
 * 
 * POST /upload-media
 * Body: FormData with file
 * 
 * Returns: { url: string } - Public URL to uploaded file
 */
functions.http('uploadMedia', async (req, res) => {
  return cors(req, res, async () => {
    try {
      // Handle file upload
      // Upload to Cloud Storage bucket
      // Return public URL
      
      res.status(200).json({ 
        url: 'https://storage.googleapis.com/your-bucket/file.jpg' 
      });
    } catch (error) {
      console.error('Error in uploadMedia:', error);
      res.status(500).json({ 
        error: 'Upload failed', 
        message: error.message 
      });
    }
  });
});

/**
 * HTTP Cloud Function: Batch Processing
 * 
 * POST /batch-analyze
 * Body: { urls: string[] }
 * 
 * Returns: Array of analysis results
 */
functions.http('batchAnalyze', async (req, res) => {
  return cors(req, res, async () => {
    try {
      const { urls } = req.body;
      
      if (!urls || !Array.isArray(urls)) {
        return res.status(400).json({ error: 'Invalid URLs array' });
      }

      // Process multiple URLs in parallel or sequential
      const results = await Promise.all(
        urls.map(url => analyzeSingleUrl(url))
      );

      res.status(200).json({ results });
    } catch (error) {
      console.error('Error in batchAnalyze:', error);
      res.status(500).json({ 
        error: 'Batch analysis failed', 
        message: error.message 
      });
    }
  });
});

async function analyzeSingleUrl(url) {
  // Implement analysis logic
  return { url, analysis: {} };
}

