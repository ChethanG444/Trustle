

export enum AgentName {
  CONTENT_INGESTION = "Content Ingestion",
  PROMPT_GENERATION = "Prompt Generation",
  TEXTUAL_ANALYSIS = "Textual Analysis",
  EMOTION_ANALYSIS = "Emotion Analysis",
  VISUAL_ANALYSIS = "Visual Analysis",
  SOURCE_INTELLIGENCE = "Source Intelligence",
  FINAL_SYNTHESIS = "Final Synthesis",
}

export enum AgentStatus {
  PENDING = "pending",
  RUNNING = "running",
  COMPLETED = "completed",
  SKIPPED = "skipped",
  ERROR = "error",
}

export type PipelineState = {
  [key in AgentName]: {
    status: AgentStatus;
    details?: string;
  };
};

export interface IngestionOutput {
  text: string;
  images: string[];
  domain: string;
}

export interface TextualAnalysisOutput {
  summary: string;
  entities: string[];
  sentiment: 'Positive' | 'Negative' | 'Neutral';
  keywords: string[];
}

export interface EmotionAnalysisOutput {
  dominant_emotion: 'Anger' | 'Fear' | 'Joy' | 'Sadness' | 'Surprise' | 'Neutral' | 'Mixed';
  manipulation_level: 'Low' | 'Medium' | 'High';
  explanation: string;
}

export interface VisualAnalysisOutput {
  visual_insights: Array<{
    image: string;
    description: string;
    labels: string[];
    manipulation_flag: 'Low' | 'Medium' | 'High';
  }>;
}

export interface EvidenceItem {
  description: string;
  finding: 'Positive' | 'Negative' | 'Neutral';
}

// NEW: Internal type for the raw, objective parameters returned by the model.
export interface SourceIntelligenceParams {
  fact_checking_rating: 'High' | 'Mixed' | 'Low' | 'Not Found';
  author_transparency: boolean;
  editorial_policy: boolean;
  cited_by_reputable_sources: boolean;
  known_bias: 'Left' | 'Right' | 'Center' | 'Satire' | 'Conspiracy' | 'None Detected';
  evidence: EvidenceItem[];
}

export interface SourceIntelligenceOutput {
  source_validity: 'High' | 'Medium' | 'Low' | 'Unknown';
  evidence: EvidenceItem[];
  trust_score: number;
  source_validity_explanation: string;
}

export interface AnalysisResults {
  ingestion?: IngestionOutput;
  textual?: TextualAnalysisOutput;
  emotion?: EmotionAnalysisOutput;
  visual?: VisualAnalysisOutput;
  source?: SourceIntelligenceOutput;
}

export interface HistoryItem {
  id: string;
  url: string;
  report: string;
  timestamp: string;
  pipelineState: PipelineState;
  analysisResults: AnalysisResults;
  isQuickScan?: boolean;
}

export interface MisinformationRecord {
  domain: string;
  url: string; // The specific URL that was flagged
  trustScore: number;
  timestamp: number;
}

export interface ChatMessage {
  role: 'user' | 'model';
  content: string;
}

export interface Comment {
  id: string;
  author: string;
  text: string;
  timestamp: string;
}