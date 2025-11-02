
import { GoogleGenAI, Type, Chat } from "@google/genai";
import {
  IngestionOutput,
  TextualAnalysisOutput,
  EmotionAnalysisOutput,
  VisualAnalysisOutput,
  SourceIntelligenceOutput,
  AnalysisResults,
  HistoryItem,
  SourceIntelligenceParams,
} from '../types';

let ai: GoogleGenAI;

const getAiClient = (): GoogleGenAI => {
    if (ai) {
        return ai;
    }
    // Check for API key from multiple sources:
    // 1. Vite's import.meta.env (standard way)
    // 2. Build-time injected process.env.API_KEY (via Vite's define)
    // 3. Runtime window.process.env.API_KEY (for development fallback)
    // @ts-ignore - process.env.API_KEY is replaced at build time by Vite define
    const viteEnvApiKey = import.meta.env.VITE_GEMINI_API_KEY;
    const buildTimeApiKey = process.env.API_KEY;
    const runtimeApiKey = (window as any).process?.env?.API_KEY;
    const apiKey = viteEnvApiKey || buildTimeApiKey || runtimeApiKey;

    if (!apiKey) {
        throw new Error("Configuration Error: Gemini API key is not set. Please add your key to the `GEMINI_API_KEY` environment variable in your `.env` file.");
    }
    
    ai = new GoogleGenAI({ apiKey });
    return ai;
};

// NEW: Automatic retry utility for transient API errors.
const MAX_ATTEMPTS = 4; // 1 initial attempt + 3 retries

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
        const delay = 1000 * Math.pow(2, attempt - 1); // 1s, 2s, 4s
        console.warn(`API call failed (attempt ${attempt}/${MAX_ATTEMPTS}). Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        console.error(`API call failed after ${attempt} attempts or with a non-retriable error.`, error);
        throw error; // Re-throw the last error
      }
    }
  }
  // This line should be unreachable due to the throw in the catch block.
  throw new Error('Max retries reached. The operation failed.');
};


export { Chat };

export const fetchUrlTitle = async (url: string): Promise<string | null> => {
  if (!url || (!url.startsWith('http://') && !url.startsWith('https://'))) {
    return null;
  }
  try {
    const prompt = `What is the exact title of the web page at this URL: ${url}? Respond with only the title text and nothing else. If you cannot find a title or access the URL, respond with the exact phrase "No title found.".`;
    
    const ai = getAiClient();
    const response = await retryWithBackoff(() => ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        tools: [{googleSearch: {}}],
        stopSequences: ['\n']
      },
    }));

    const title = response.text?.trim();
    
    if (title && title.toLowerCase() !== 'no title found.' && title.length > 0) {
      return title;
    }
    return null;
  } catch (error) {
    console.error("Error fetching URL title:", error);
    return null;
  }
};

// FIX: Added performContentIngestion to encapsulate the logic and avoid exporting the `ai` client.
export const performContentIngestion = async (url: string): Promise<IngestionOutput> => {
    const ingestionPrompt = `
        Use your Google Search tool to look up the content of the web page at this URL: ${url}

        Your goal is to extract as much meaningful text as possible from what the search tool provides.
        1. Analyze the search results for the URL.
        2. Extract the main textual content. This could be a full article, a detailed summary, or an introductory paragraph. Prioritize the most substantial text available.
        3. After analyzing, you MUST format your entire response as a single JSON object inside a markdown code block. The JSON object must match this exact schema:
            {
              "success": boolean, // true if you found any text, false otherwise
              "text": "string", // the extracted text, or an empty string on failure
              "reason": "string" // an explanation if success is false, empty string if success is true
            }
        4. If you find any usable text content (even if it's just a summary): set "success" to true and populate the "text" field.
        5. If the search tool returns no results or no textual content for the URL: set "success" to false and provide a brief "reason" for the failure (e.g., "The search tool found no content for this URL."). Do not state that you cannot access URLs directly. Focus on the tool's result.
        6. Your response MUST begin with \`\`\`json and end with \`\`\` and contain ONLY the JSON object.
    `;
    const ai = getAiClient();
    const ingestionResponse = await retryWithBackoff(() => ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: ingestionPrompt,
        config: {
            systemInstruction: `You are a web content ingestion agent. Your ONLY function is to use the provided Google Search tool to look up a URL and extract its main textual content. You CANNOT access websites directly. Your goal is to extract the most substantial text available from the search tool's results. You MUST return a JSON object with the specified schema. Base your success on whether the tool provided any text, not on whether you accessed the full page.`,
            tools: [{googleSearch: {}}],
        },
    }));
    
    const responseText = ingestionResponse.text;
    if (!responseText) {
        throw new Error("The model returned no content, which can happen if the page is protected or inaccessible.");
    }

    let jsonString = responseText;
    const match = jsonString.match(/```json\s*([\s\S]*?)\s*```/);

    if (match && match[1]) {
        jsonString = match[1];
    } else {
        const jsonStart = jsonString.indexOf('{');
        const jsonEnd = jsonString.lastIndexOf('}');
        if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
            jsonString = jsonString.substring(jsonStart, jsonEnd + 1);
        }
    }

    let ingestionJson: { success: boolean; text: string; reason: string; };
    try {
        ingestionJson = JSON.parse(jsonString);

        // Handle cases where the model omits the 'reason' field on success
        if (ingestionJson.success === true && typeof ingestionJson.reason === 'undefined') {
            ingestionJson.reason = '';
        }
        
        if (typeof ingestionJson.success !== 'boolean' || typeof ingestionJson.text !== 'string' || typeof ingestionJson.reason !== 'string') {
            throw new Error("JSON from model is missing required properties 'success', 'text', or 'reason'.");
        }
    } catch (e) {
        console.error("Failed to parse ingestion JSON from model response:", jsonString, e);
        if (jsonString.includes("I do not have the ability to directly access external websites") || jsonString.includes("I am unable to access external websites")) {
            throw new Error("The model's search tool was unable to retrieve content from this URL. It may be blocked or inaccessible.");
        }
        throw new Error("The content ingestion agent failed to process the URL. The model's response was not in the expected format.");
    }

    if (!ingestionJson.success) {
        const reason = ingestionJson.reason || "The page might be protected, JavaScript-heavy, or primarily contain images.";
        throw new Error(reason);
    }
    
    const extractedText = ingestionJson.text.trim();
    if (!extractedText) {
        throw new Error("The model reported success but returned no text. The page might be empty or contain only non-textual content.");
    }

    const domain = new URL(url).hostname;
    return { text: extractedText, images: [], domain };
};

// NEW: Prompt Generation Agent for RAG-style prompting
export const generatePromptForRAG = async (context: string, agentTask: string): Promise<string> => {
  const userObjective = `Analyze the provided text to identify potential misinformation, bias, and manipulation tactics, with the goal of producing a structured intelligence brief.`;

  const prompt = `
    Based on the user's objective and the provided context, generate an optimized, highly-detailed set of instructions for a subordinate AI agent.

    **User Objective:** ${userObjective}
    **Subordinate Agent's Task:** ${agentTask}

    **Context for Analysis (first 5000 characters):**
    ---
    ${context.substring(0, 5000)}
    ---

    **Your Task:**
    Create a new prompt (instructions only) that a subordinate agent will use to analyze the complete text. This new prompt must:
    1.  Clearly state the agent's specific task: "${agentTask}".
    2.  Incorporate key details, entities, or themes from the context to make the instructions specific and relevant (e.g., "focus on the arguments related to [entity from context]").
    3.  Remind the agent to analyze the FULL text that will be provided to it separately.
    4.  Your output MUST be ONLY the text of the generated instructions. Do not include any preamble, explanation, or markdown formatting. Just the raw instruction text.
    
    Example Output: "Analyze the following text regarding international trade policy. Summarize the main arguments, identify the key countries and organizations mentioned, determine the overall sentiment towards the policy, and list the top 5 keywords related to the economic impact."
  `;

  const ai = getAiClient();
  const response = await retryWithBackoff(() => ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      systemInstruction: `You are an expert AI Prompt Engineer in a multi-agent system. Your role is to craft effective prompts for other specialized AI agents. You will be given a high-level user objective, the specific task for a subordinate agent, and the context that agent will work on. Your output must be ONLY the text for the new prompt's instructions.`,
    },
  }));

  return response.text.trim();
};

export const performTextualAnalysis = async (text: string, dynamicInstructions: string): Promise<TextualAnalysisOutput> => {
  const prompt = `
    ${dynamicInstructions}

    Analyze the following full text content. Your response must be a single, clean JSON object.

    Text to analyze:
    ---
    ${text.substring(0, 15000)}
    ---
  `;

  const ai = getAiClient();
  const response = await retryWithBackoff(() => ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      systemInstruction: `You are an expert Textual Analysis AI. Your purpose is to dissect and understand written content with high accuracy. 
      Perform these tasks:
        1. Summarize the text in 3-4 concise sentences.
        2. Extract up to 5 of the most prominent named entities (people, organizations, locations).
        3. Determine the overall sentiment (Positive, Negative, Neutral).
        4. List the top 5 most relevant keywords or topics.
      Your output must conform to the provided JSON schema.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING },
          entities: { type: Type.ARRAY, items: { type: Type.STRING } },
          sentiment: { type: Type.STRING, enum: ['Positive', 'Negative', 'Neutral'] },
          keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
        },
        required: ['summary', 'entities', 'sentiment', 'keywords'],
      },
    }
  }));
  
  const jsonString = response.text;
  return JSON.parse(jsonString) as TextualAnalysisOutput;
};

export const performEmotionAnalysis = async (text: string): Promise<EmotionAnalysisOutput> => {
  const prompt = `
    Analyze the emotional tone of the following text. Your response must be a single, clean JSON object.

    Text to analyze:
    ---
    ${text.substring(0, 15000)}
    ---
  `;
  
  const ai = getAiClient();
  const response = await retryWithBackoff(() => ai.models.generateContent({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      systemInstruction: `You are an Emotion Analysis AI specializing in detecting intent and manipulation. 
      Analyze the text to perform these tasks:
        1. Identify the dominant emotion ('Anger', 'Fear', 'Joy', 'Sadness', 'Surprise', 'Neutral', 'Mixed').
        2. Assess the level of emotional manipulation ('Low', 'Medium', 'High'). 'High' or 'Medium' should be used for content that seems designed to provoke a strong emotional reaction (e.g., outrage, fear, extreme excitement) rather than inform.
        3. Provide a brief, one-sentence 'explanation' for your assessment.
      Your output must conform to the provided JSON schema.`,
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          dominant_emotion: { type: Type.STRING, enum: ['Anger', 'Fear', 'Joy', 'Sadness', 'Surprise', 'Neutral', 'Mixed'] },
          manipulation_level: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
          explanation: { type: Type.STRING },
        },
        required: ['dominant_emotion', 'manipulation_level', 'explanation'],
      },
    }
  }));
  
  const jsonString = response.text;
  return JSON.parse(jsonString) as EmotionAnalysisOutput;
};


export const performVisualAnalysis = async (
  imageData: { data: string; mimeType: string } | Array<{ data: string; mimeType: string }>
): Promise<VisualAnalysisOutput> => {
  const commonSchema = {
    type: Type.OBJECT,
    properties: {
      visual_insights: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            image: { type: Type.STRING },
            description: { type: Type.STRING },
            labels: { type: Type.ARRAY, items: { type: Type.STRING } },
            manipulation_flag: { type: Type.STRING, enum: ['Low', 'Medium', 'High'] },
          },
          required: ['image', 'description', 'labels', 'manipulation_flag'],
        },
      },
    },
    required: ['visual_insights'],
  };

  let requestBody;

  if (Array.isArray(imageData)) {
    // Video frames analysis
    const prompt = `Analyze the following sequence of frames from a short video clip. Describe the primary action or event taking place, identify key objects, and assess if there is any sign of manipulation. Your response must be a single, clean JSON object.`;
    const textPart = { text: prompt };
    const imageParts = imageData.map(frame => ({ inlineData: { data: frame.data, mimeType: frame.mimeType } }));
    
    requestBody = {
      model: 'gemini-2.5-flash',
      contents: { parts: [...imageParts, textPart] },
      config: {
        systemInstruction: `You are an expert digital forensics analyst specializing in video analysis. Your task is to analyze a sequence of frames and provide a structured JSON report summarizing the video's content.
        The JSON object must contain a single key "visual_insights", which is an array containing a single object with these keys:
          - "image": A constant string set to "Video Clip".
          - "description": A detailed, one-paragraph description of the actions and events occurring across the frames.
          - "labels": An array of 5-7 strings describing primary objects or concepts present throughout the video.
          - "manipulation_flag": A string assessing the likelihood of digital manipulation ('Low', 'Medium', 'High') based on consistency between frames.`,
        responseMimeType: 'application/json',
        responseSchema: commonSchema,
      },
    };
  } else {
    // Single image analysis
    const prompt = `Analyze the provided image and respond ONLY with the JSON object described in the system instruction.`;
    const imagePart = { inlineData: { mimeType: imageData.mimeType, data: imageData.data } };

    requestBody = {
      model: 'gemini-2.5-flash',
      contents: { parts: [imagePart, { text: prompt }] },
      config: {
        systemInstruction: `You are an expert digital forensics analyst specializing in image verification. Your task is to analyze an image and provide a structured JSON report.
        The JSON object must contain a single key "visual_insights", which is an array containing a single object with these keys:
          - "image": A constant string set to "Uploaded Image".
          - "description": A detailed, one-paragraph description of the image's content, composition, and any notable actions.
          - "labels": An array of 5-7 strings describing primary objects or concepts.
          - "manipulation_flag": A string assessing the likelihood of digital manipulation ('Low', 'Medium', 'High') based on artifacts, shadows, and consistency.`,
        responseMimeType: 'application/json',
        responseSchema: commonSchema,
      },
    };
  }

  const ai = getAiClient();
  const response = await retryWithBackoff(() => ai.models.generateContent(requestBody));
  const jsonString = response.text;
  return JSON.parse(jsonString) as VisualAnalysisOutput;
};

export const performSourceIntelligence = async (domain: string): Promise<SourceIntelligenceOutput> => {
    const prompt = `
        Provide a credibility assessment for the domain: ${domain}.
        Use your search tool to find information about its reputation, ownership, and standards.
        Your response MUST begin with \`\`\`json and end with \`\`\` and contain ONLY the JSON object.
        The JSON object must match the exact structure described in the system instructions.
    `;
    const ai = getAiClient();
    const response = await retryWithBackoff(() => ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          systemInstruction: `You are a Source Intelligence Agent. Your goal is to research a web domain using Google Search and provide a structured JSON summary of objective credibility factors.
          Do NOT invent a trust score. Provide only the requested parameters based on your search results.
          
          The JSON object must have the following structure:
          {
            "fact_checking_rating": "'High', 'Mixed', 'Low', or 'Not Found'",
            "author_transparency": boolean,
            "editorial_policy": boolean,
            "cited_by_reputable_sources": boolean,
            "known_bias": "'Left', 'Right', 'Center', 'Satire', 'Conspiracy', or 'None Detected'",
            "evidence": [
              { "description": "string", "finding": "'Positive', 'Negative', or 'Neutral'" }
            ]
          }
          
          'evidence' must be an array of at least 3 objects with 'description' and 'finding'. Evidence should be specific, verifiable facts found during your search.`,
          tools: [{googleSearch: {}}],
        },
    }));

    const responseText = response.text;
    if (!responseText) {
        throw new Error("Pipeline Error: The source intelligence agent returned no content. The domain may be too new or obscure for analysis.");
    }

    let jsonString = responseText;
    const match = jsonString.match(/```json\s*([\s\S]*?)\s*```/);

    if (match && match[1]) {
        jsonString = match[1];
    } else {
        const jsonStart = jsonString.indexOf('{');
        const jsonEnd = jsonString.lastIndexOf('}');
        if (jsonStart !== -1 && jsonEnd !== -1 && jsonEnd > jsonStart) {
            jsonString = jsonString.substring(jsonStart, jsonEnd + 1);
        }
    }
    
    let params: SourceIntelligenceParams;
    try {
        params = JSON.parse(jsonString);
        if (!params.fact_checking_rating || !params.evidence || !Array.isArray(params.evidence)) {
             throw new Error("Parsed JSON is missing required fields for source intelligence.");
        }
    } catch (e) {
        console.error("Failed to parse source intelligence JSON from model response:", jsonString, e);
        throw new Error("The source intelligence agent failed to respond in the expected JSON format. The response may have been blocked or malformed.");
    }
    
    // --- LOCAL TRUST SCORE CALCULATION ---
    let score = 50;
    const explanationFactors: string[] = [];

    // 1. Fact Checking Rating (Weight: 30)
    switch (params.fact_checking_rating) {
        case 'High':
            score += 30;
            explanationFactors.push("a strong fact-checking history");
            break;
        case 'Mixed':
            score += 5;
            explanationFactors.push("a mixed fact-checking record");
            break;
        case 'Low':
            score -= 25;
            explanationFactors.push("a poor fact-checking history");
            break;
        case 'Not Found':
            score -= 5;
            explanationFactors.push("an unknown fact-checking history");
            break;
    }

    // 2. Author Transparency (Weight: 15)
    if (params.author_transparency) {
        score += 15;
    } else {
        score -= 15;
        explanationFactors.push("a lack of author transparency");
    }

    // 3. Editorial Policy (Weight: 10)
    if (params.editorial_policy) {
        score += 10;
    } else {
        score -= 5;
    }

    // 4. Cited by Reputable Sources (Weight: 15)
    if (params.cited_by_reputable_sources) {
        score += 15;
        explanationFactors.push("being cited by reputable sources");
    }

    // 5. Known Bias (Weight: up to -40)
    switch (params.known_bias) {
        case 'Satire':
        case 'Conspiracy':
            score -= 40;
            explanationFactors.push(`being a source of ${params.known_bias.toLowerCase()}`);
            break;
        case 'Left':
        case 'Right':
            score -= 10;
            explanationFactors.push(`a documented ${params.known_bias.toLowerCase()} bias`);
            break;
        case 'Center':
            score += 5;
            break;
    }

    const trust_score = Math.max(0, Math.min(100, Math.round(score)));

    let source_validity: 'High' | 'Medium' | 'Low';
    if (trust_score >= 80) {
        source_validity = 'High';
    } else if (trust_score >= 40) {
        source_validity = 'Medium';
    } else {
        source_validity = 'Low';
    }

    // Generate explanation
    let source_validity_explanation = `The source validity is rated as ${source_validity} with a score of ${trust_score}/100. `;
    if (explanationFactors.length > 0) {
        source_validity_explanation += `This is primarily based on ${explanationFactors.slice(0, 2).join(' and ')}.`;
    } else if (params.author_transparency && params.editorial_policy) {
         source_validity_explanation += "This is based on its transparency and clear editorial standards.";
    } else {
         source_validity_explanation += "This is based on a balanced assessment of available credibility factors.";
    }

    return {
        trust_score,
        source_validity,
        source_validity_explanation,
        evidence: params.evidence,
    };
};


export const generateFinalBrief = async function* (
  results: AnalysisResults
): AsyncGenerator<string> {
  const { textual, source, visual } = results;
  
  const formattedEvidence = source?.evidence
    .map(e => `- [${e.finding}] ${e.description}`)
    .join('\n    ');

  const prompt = `
    Synthesize the findings from the structured data below into a final 'Actionable Intelligence Brief'. 
    
    Here is the data:
    ${source ? `
    **Source Credibility Assessment:**
    - Validity: ${source.source_validity}
    - Trust Score: ${source.trust_score}/100
    - Justification: ${source.source_validity_explanation}
    - Supporting Evidence:
    ${formattedEvidence}
    ` : ''}

    ${textual ? `
    **Textual Analysis:**
    - Summary: ${textual.summary}
    - Key Entities: ${textual.entities.join(', ')}
    - Sentiment: ${textual.sentiment}
    - Keywords: ${textual.keywords.join(', ')}
    ` : ''}
    
    ${visual ? `
    **Visual Analysis:**
    - Content Type: ${visual.visual_insights[0].image}
    - Description: ${visual.visual_insights[0].description}
    - Detected Labels: ${visual.visual_insights[0].labels.join(', ')}
    - Manipulation Flag: ${visual.visual_insights[0].manipulation_flag}
    ` : ''}

    ---

    Generate the brief based on the information you have. If a section of data is missing, note it where appropriate in your analysis. Your tone should be objective and analytical.
  `;

  const ai = getAiClient();
  const responseStream = await retryWithBackoff(() => ai.models.generateContentStream({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
        systemInstruction: `You are a senior intelligence analyst. Your task is to write a clear, concise, and actionable intelligence brief in Markdown format based on data from various analytical agents.
        
        Structure your brief with these exact sections, using '##' for each heading:
        
        ## Executive Summary
        A 2-3 sentence "so what" conclusion for a busy decision-maker. This is the most critical part.
        
        ## Key Findings
        A bulleted list synthesizing the most important insights. Do not just list the inputs; connect them.
        
        ## Identified Risks
        A bulleted list of potential risks, including both immediate and cascading (second-order) effects. For example, beyond just misinformation, consider potential economic disruption, reputational damage to involved entities, or erosion of public trust.
        
        ## Opportunities
        A bulleted list of proactive solutions, mitigation strategies, and positive actions that could be taken in response to the findings. This should shift from just identifying a problem to suggesting a complete response plan (e.g., "Recommend issuing a policy clarification," "Advocate for independent fact-checking," "Engage corporate partners for support").
        
        ## Overall Confidence Score
        A confidence rating (High, Medium, or Low) in this analysis, with a brief justification. Justify the score by referencing the completeness and reliability of the input data (e.g., 'Confidence is Medium because the source trust score is low.').
        
        Do not include the '---' separator in your output.`
    }
  }));

  for await (const chunk of responseStream) {
    yield chunk.text;
  }
};

export const startFollowUpChat = (report: string): Chat => {
  const ai = getAiClient();
  const chat = ai.chats.create({
    model: 'gemini-2.5-flash',
    config: {
      systemInstruction: `You are a helpful intelligence analyst assistant. The user has just received the following "Actionable Intelligence Brief". Your role is to answer their follow-up questions about this specific brief. Be concise and refer only to the information contained within the brief provided below. Do not invent new information or access external tools.

---
**INTELLIGENCE BRIEF CONTEXT:**
${report}
---
`,
    },
  });
  return chat;
};

export const generateComparisonBrief = async function* (
  reports: HistoryItem[]
): AsyncGenerator<string> {

  const formattedReports = reports.map((item, index) => {
    const { url, timestamp, analysisResults } = item;
    const { textual, source, visual } = analysisResults;

    const formattedEvidence = source?.evidence
      .map(e => `- [${e.finding}] ${e.description}`)
      .join('\n      ');

    return `
    --- REPORT ${index + 1} ---
    Source URL: ${url}
    Analysis Date: ${new Date(timestamp).toUTCString()}
    ${source ? `
    **Source Credibility Assessment:**
    - Validity: ${source.source_validity}
    - Trust Score: ${source.trust_score}/100
    - Supporting Evidence:
      ${formattedEvidence}
    ` : ''}
    ${textual ? `
    **Textual Analysis:**
    - Summary: ${textual.summary}
    - Key Entities: ${textual.entities.join(', ')}
    - Sentiment: ${textual.sentiment}
    ` : ''}
    ${visual ? `
    **Visual Analysis:**
    - Manipulation Flag: ${visual.visual_insights[0].manipulation_flag}
    ` : ''}
    --- END REPORT ${index + 1} ---
    `;
  }).join('\n\n');

  const prompt = `
    Analyze and compare the following intelligence reports. Synthesize the findings into a single, comprehensive 'Comparative Intelligence Brief'.

    Here is the data:
    ${formattedReports}

    ---

    Generate the comparative brief based ONLY on the information provided. Your tone should be objective and analytical.
  `;

  const ai = getAiClient();
  const responseStream = await retryWithBackoff(() => ai.models.generateContentStream({
    model: 'gemini-2.5-flash',
    contents: prompt,
    config: {
      systemInstruction: `You are a senior intelligence analyst. Your task is to write a clear, concise comparative intelligence brief in Markdown format based on data from multiple reports.
      
      Structure your brief with these exact sections, using '##' for each heading:
      
      ## Comparative Summary
      A 2-3 sentence high-level synthesis of the reports. What is the main story when looking at them together?
      
      ## Key Similarities & Differences
      A bulleted list highlighting the most important overlapping findings (similarities) and conflicting or unique findings (differences). Use subheadings '### Similarities' and '### Differences'.
      
      ## Evolving Trends
      (If applicable, based on timestamps) A bulleted list identifying any trends or changes in the subject matter over time between the reports. If not applicable, state "No significant trends identified."
      
      ## Synthesized Conclusion
      A final assessment that combines the insights from all sources into a unified conclusion. What is the overall takeaway for a decision-maker?
      `,
    }
  }));

  for await (const chunk of responseStream) {
    yield chunk.text;
  }
};
