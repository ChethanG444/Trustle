import React, { useState, useCallback, useEffect } from 'react';
import URLInput from './components/URLInput';
import AgentPipeline from './components/AgentPipeline';
import ReportDisplay from './components/ReportDisplay';
import HistorySidebar from './components/HistorySidebar';
import FollowUpChat from './components/FollowUpChat';
import ComparisonReportDisplay from './components/ComparisonReportDisplay';
import SettingsPage from './pages/SettingsPage';
import CommentsSection from './components/CommentsSection';
import TrendingPage from './components/TrendingPage';
import { AgentName, AgentStatus, PipelineState, AnalysisResults, IngestionOutput, HistoryItem, TextualAnalysisOutput, VisualAnalysisOutput, ChatMessage, EmotionAnalysisOutput, MisinformationRecord, Comment } from './types';
import { INITIAL_PIPELINE_STATE } from './constants';
// FIX: Removed `ai` import and added `performContentIngestion` to fix module export error.
import { performTextualAnalysis, performEmotionAnalysis, performVisualAnalysis, generateFinalBrief, performSourceIntelligence, performContentIngestion, startFollowUpChat, Chat, generateComparisonBrief, generatePromptForRAG } from './services/geminiService';
import { addMisinformationRecord, getMisinformationRecordByDomain, openDB } from './services/db';
import { getReportByUrl, saveReport, getCommentsByUrl, addComment, getAllReports, getAllComments, getAllRatings, addRating } from './services/cloudDB';
import { loadUserHistory, addHistoryItem, clearUserHistory } from './services/historyService';
import { getFriendlyErrorMessage } from './utils';
import { auth } from './firebase';
import { XMarkIcon, ShieldCheckIcon } from './components/icons/AgentIcons';
import DynamicBackground from './components/DynamicBackground';

interface AppProps {
  currentUser: string;
  onLogout: () => void;
}

type View = 'analysis' | 'comparison' | 'settings' | 'trending';

export interface TrendingTopic {
    url: string;
    report: HistoryItem;
    score: number;
}

const extractFramesFromVideo = (videoFile: File, frameCount: number = 5): Promise<Array<{ data: string; mimeType: string; }>> => {
    return new Promise((resolve, reject) => {
        const video = document.createElement('video');
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        const frames: Array<{ data: string; mimeType: string; }> = [];
        
        video.muted = true;
        video.playsInline = true;

        video.onloadedmetadata = () => {
            canvas.width = video.videoWidth;
            canvas.height = video.videoHeight;
            const duration = video.duration;
            if (duration === Infinity) { // Handle streams
              reject("Cannot extract frames from a live stream.");
              return;
            }
            const interval = duration > 0 ? duration / frameCount : 0;

            let capturedFrames = 0;

            const captureFrame = (time: number) => {
                video.currentTime = time;
            };

            video.onseeked = () => {
                if (context && capturedFrames < frameCount) {
                    context.drawImage(video, 0, 0, canvas.width, canvas.height);
                    const dataUrl = canvas.toDataURL('image/jpeg');
                    const [, data] = dataUrl.split(',');
                    frames.push({ data, mimeType: 'image/jpeg' });
                    capturedFrames++;
                    
                    if (capturedFrames >= frameCount) {
                        URL.revokeObjectURL(video.src);
                        resolve(frames);
                    } else {
                        captureFrame(capturedFrames * interval);
                    }
                }
            };
            
            // Start capturing the first frame
            captureFrame(0);
        };
        
        video.onerror = (e) => {
            reject("Error loading video file for frame extraction.");
            URL.revokeObjectURL(video.src);
        };
        
        const videoUrl = URL.createObjectURL(videoFile);
        video.src = videoUrl;
        video.load();
    });
};


const App: React.FC<AppProps> = ({ currentUser, onLogout }) => {
  // Get Firebase user UID for database operations
  // Fallback to currentUser if auth is not available
  const firebaseUserId = auth?.currentUser?.uid || currentUser || '';
  
  // Core analysis state
  const [url, setUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [pipelineState, setPipelineState] = useState<PipelineState>(INITIAL_PIPELINE_STATE);
  const [analysisResults, setAnalysisResults] = useState<AnalysisResults>({});
  const [finalReport, setFinalReport] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isCachedReport, setIsCachedReport] = useState(false);
  const [cachedReportTimestamp, setCachedReportTimestamp] = useState<string | null>(null);
  
  // View and History
  const [view, setView] = useState<View>('analysis');
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [activeAnalysisId, setActiveAnalysisId] = useState<string | null>(null);

  // Misinformation Memory State
  const [misinformationWarning, setMisinformationWarning] = useState<MisinformationRecord | null>(null);

  // Follow-up Chat State
  const [chatSession, setChatSession] = useState<Chat | null>(null);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [isChatLoading, setIsChatLoading] = useState<boolean>(false);
  
  // Comparative Analysis State
  const [isCompareMode, setIsCompareMode] = useState(false);
  const [selectedHistoryIds, setSelectedHistoryIds] = useState<string[]>([]);
  const [isComparing, setIsComparing] = useState(false);
  const [comparisonReport, setComparisonReport] = useState<string | null>(null);

  // Comments State
  const [comments, setComments] = useState<Comment[]>([]);
  const [isCommentLoading, setIsCommentLoading] = useState(false);

  // Trending & Rating State
  const [trendingTopics, setTrendingTopics] = useState<TrendingTopic[]>([]);
  const [ratedUrls, setRatedUrls] = useState<Set<string>>(new Set());
  
  const calculateTrendingTopics = useCallback(async () => {
    try {
        const [allReports, allComments, allRatings] = await Promise.all([
            getAllReports(),
            getAllComments(),
            getAllRatings()
        ]);

        const scoredTopics = Object.values(allReports)
            .map(report => {
                const url = report.url;
                if (!url || !url.startsWith('http')) {
                    return null;
                }
                const comments = allComments[url] || [];
                const ratings = allRatings[url] || [];
                const numComments = comments.length;
                const avgRating = ratings.length > 0 ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;
                
                // Score: average rating (1-10) times number of interactions (comments + ratings)
                // Add 1 to interactions to give rated-but-uncommented items a score.
                const score = avgRating * (numComments + ratings.length + 1);

                return { url, report, score };
            })
            .filter((item): item is TrendingTopic => item !== null && item.score > 0);

        scoredTopics.sort((a, b) => b.score - a.score);

        setTrendingTopics(scoredTopics.slice(0, 10));

    } catch (e) {
        console.error("Failed to calculate trending topics:", e);
    }
  }, []);

  // Load history and watchlist on mount
  useEffect(() => {
    openDB().catch(err => console.error("Failed to initialize DB:", err));
    const loadHistory = async () => {
      if (!firebaseUserId) return;
      try {
        const loadedHistory = await loadUserHistory(firebaseUserId);
        setHistory(loadedHistory);
      } catch (error) {
        console.error("Failed to load history from Firestore:", error);
      }
    };
    loadHistory();
    calculateTrendingTopics();
  }, [firebaseUserId, calculateTrendingTopics]);

  const resetAnalysisState = () => {
    setView('analysis');
    setUrl('');
    setIsLoading(false);
    setPipelineState(INITIAL_PIPELINE_STATE);
    setAnalysisResults({});
    setFinalReport(null);
    setError(null);
    setActiveAnalysisId(null);
    setChatSession(null);
    setChatMessages([]);
    setIsChatLoading(false);
    setIsCompareMode(false);
    setSelectedHistoryIds([]);
    setIsComparing(false);
    setComparisonReport(null);
    setIsCachedReport(false);
    setCachedReportTimestamp(null);
    setComments([]);
    setIsCommentLoading(false);
  };

  const handleNewAnalysis = () => {
    resetAnalysisState();
    setMisinformationWarning(null);
  };

  const handleSelectHistory = async (id: string) => {
    const item = history.find(h => h.id === id);
    if (item) {
        setView('analysis');
        setIsLoading(false);
        setError(null);
        setUrl(item.url);
        setFinalReport(item.report);
        setPipelineState(item.pipelineState);
        setAnalysisResults(item.analysisResults || {});
        setActiveAnalysisId(item.id);
        
        setChatMessages([]);
        if (item.report) {
            const session = startFollowUpChat(item.report);
            setChatSession(session);
            setChatMessages([{ role: 'model', content: "This is a past report. Feel free to ask me any questions about it." }]);
        } else {
            setChatSession(null);
        }

        setIsCompareMode(false);
        setSelectedHistoryIds([]);
        setMisinformationWarning(null);
        
        // Fetch comments for this historic item
        if (item.url && item.url.startsWith('http')) {
            setIsCommentLoading(true);
            try {
                const fetchedComments = await getCommentsByUrl(item.url);
                setComments(fetchedComments);
            } finally {
                setIsCommentLoading(false);
            }
        } else {
            setComments([]);
        }
    }
  };

  const handleClearHistory = async () => {
    if (window.confirm("Are you sure you want to clear all analysis history? This action cannot be undone.")) {
      try {
        await clearUserHistory(firebaseUserId);
        setHistory([]);
      } catch (error) {
        console.error("Failed to clear history from Firestore:", error);
      }
      if (activeAnalysisId) {
        resetAnalysisState();
      }
    }
  };


  const handleToggleCompareMode = () => {
    setIsCompareMode(!isCompareMode);
    setSelectedHistoryIds([]);
    setView('analysis'); // Ensure we are on the analysis view
  };

  const handleSelectItemForCompare = (id: string) => {
    setSelectedHistoryIds(prev =>
      prev.includes(id) ? prev.filter(i => i !== id) : [...prev, id]
    );
  };

  const handleRunComparison = async () => {
    if (selectedHistoryIds.length < 2) return;
    
    setIsComparing(true);
    setComparisonReport('');
    setError(null);

    const reportsToCompare = history.filter(item => selectedHistoryIds.includes(item.id));
    
    try {
      const briefStream = generateComparisonBrief(reportsToCompare);
      for await (const chunk of briefStream) {
        setComparisonReport(prev => (prev ?? '') + chunk);
      }
      setView('comparison');
      setIsCompareMode(false);
      
    } catch (err) {
      console.error("Comparison Error:", err);
      const friendlyMessage = getFriendlyErrorMessage(err);
      setError(`Comparison failed: ${friendlyMessage}`);
      setIsCompareMode(false);
      setSelectedHistoryIds([]);
    } finally {
      setIsComparing(false);
    }
  };

    const handleNavigateToSettings = () => {
        setView('settings');
    };

    const handleNavigateToTrending = () => {
        setView('trending');
    };

    const handleUpdatePassword = (newPassword: string): Promise<void> => {
        // This is a simulation. In a real app, this would be an API call.
        // We are intentionally not touching localStorage to avoid storing passwords.
        return new Promise((resolve) => {
            console.log("Simulating password update for user:", currentUser);
            setTimeout(() => resolve(), 500);
        });
    };

    const handleDeleteAccount = async (): Promise<void> => {
        try {
            // Clear user history from Firestore
            try {
                await clearUserHistory(firebaseUserId);
            } catch (e) { 
                console.error("Could not remove history on account deletion", e); 
            }
            // Note: User deletion from Firebase Auth should be handled separately in Main.tsx
            // This function only clears the user's data
        } catch (error) {
            console.error("Error deleting account:", error);
            throw new Error("Failed to delete account data.");
        }
    };


  const handleRunPipeline = useCallback(async ({ url: submittedUrl, imageFile, videoFile, textInput, scanMode }: { url: string; imageFile: File | null; videoFile: File | null; textInput: string; scanMode: 'full' | 'quick' }) => {
    if (!submittedUrl && !imageFile && !videoFile && !textInput) return;

    resetAnalysisState();
    
    // Check global database first for URL submissions
    if (submittedUrl) {
      const cachedReport = await getReportByUrl(submittedUrl);
      if (cachedReport) {
        setIsLoading(true); // Brief loading state
        setUrl(cachedReport.url);
        setTimeout(async () => {
          setPipelineState(cachedReport.pipelineState);
          setAnalysisResults(cachedReport.analysisResults);
          setFinalReport(cachedReport.report);
          setActiveAnalysisId(cachedReport.id);
          setIsCachedReport(true);
          setCachedReportTimestamp(cachedReport.timestamp);

          // Fetch comments for cached report
          setIsCommentLoading(true);
          try {
            const fetchedComments = await getCommentsByUrl(cachedReport.url);
            setComments(fetchedComments);
          } finally {
            setIsCommentLoading(false);
          }

          // Check if this report is already in history
          setHistory(prevHistory => {
            if (prevHistory.some(item => item.id === cachedReport.id)) return prevHistory;
            // Save to Firestore
            addHistoryItem(firebaseUserId, cachedReport).catch(e => console.error("Failed to save cached report to Firestore:", e));
            return [cachedReport, ...prevHistory];
          });

          if (cachedReport.report) {
            const session = startFollowUpChat(cachedReport.report);
            setChatSession(session);
            setChatMessages([{ role: 'model', content: "This is a past report from our global database. Feel free to ask me any questions about it." }]);
          }
          setIsLoading(false);
        }, 500);
        return;
      }
    }
    
    setMisinformationWarning(null);
    if (submittedUrl) {
      try {
        const urlDomain = new URL(submittedUrl).hostname;
        const record = await getMisinformationRecordByDomain(urlDomain);
        if (record) {
          setMisinformationWarning(record);
        }
      } catch (e) {
        console.error("Could not check misinformation log:", e);
      }
    }
    
    setUrl(submittedUrl || (textInput ? "Direct Text Input" : (imageFile ? imageFile.name : videoFile!.name)));
    setIsLoading(true);

    let currentPipelineState = { ...INITIAL_PIPELINE_STATE };
    const updateAndTrackStatus = (agent: AgentName, status: AgentStatus, details?: string) => {
        currentPipelineState = { ...currentPipelineState, [agent]: { status, details } };
        setPipelineState(currentPipelineState);
    };
    
    let currentAnalysisResults: AnalysisResults = {};
    let imageData: { data: string; mimeType: string; } | null = null;

    try {
      // --- STAGE 1: INGESTION ---
      if (imageFile) {
        try {
          const base64String = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.readAsDataURL(imageFile);
            reader.onload = () => resolve(reader.result as string);
            reader.onerror = error => reject(error);
          });
          const [meta, data] = base64String.split(',');
          imageData = { data, mimeType: meta.split(';')[0].split(':')[1] };
        } catch (e) {
          throw new Error("Failed to read image file.");
        }
      }

      if (submittedUrl) {
        updateAndTrackStatus(AgentName.CONTENT_INGESTION, AgentStatus.RUNNING, "Ingesting content from URL...");
        const ingestionResult = await performContentIngestion(submittedUrl);
        currentAnalysisResults.ingestion = ingestionResult;
        setAnalysisResults(currentAnalysisResults);
        updateAndTrackStatus(AgentName.CONTENT_INGESTION, AgentStatus.COMPLETED, "Text extracted");
      } else if (textInput) {
        updateAndTrackStatus(AgentName.CONTENT_INGESTION, AgentStatus.RUNNING, "Processing direct text...");
        const ingestionResult: IngestionOutput = { text: textInput, images: [], domain: '' };
        currentAnalysisResults.ingestion = ingestionResult;
        setAnalysisResults(currentAnalysisResults);
        updateAndTrackStatus(AgentName.CONTENT_INGESTION, AgentStatus.COMPLETED, "Text processed");
      } else {
         updateAndTrackStatus(AgentName.CONTENT_INGESTION, AgentStatus.SKIPPED, "No URL or text provided");
      }

      // --- STAGE 2: PARALLEL ANALYSIS ---
      const analysisPromises: Promise<Partial<AnalysisResults>>[] = [];

      // Quick Scan mode only runs Source Intelligence
      if (scanMode === 'quick') {
          updateAndTrackStatus(AgentName.PROMPT_GENERATION, AgentStatus.SKIPPED, "Skipped in Quick Scan");
          updateAndTrackStatus(AgentName.TEXTUAL_ANALYSIS, AgentStatus.SKIPPED, "Skipped in Quick Scan");
          updateAndTrackStatus(AgentName.EMOTION_ANALYSIS, AgentStatus.SKIPPED, "Skipped in Quick Scan");
          updateAndTrackStatus(AgentName.VISUAL_ANALYSIS, AgentStatus.SKIPPED, "Skipped in Quick Scan");
      } else { // Full Scan Mode - Run all agents in parallel
          // Textual and Emotion Analysis Promise
          if (currentAnalysisResults.ingestion?.text) {
              const textToAnalyze = currentAnalysisResults.ingestion.text;
              
              const textualPromise = (async (): Promise<Partial<AnalysisResults>> => {
                  updateAndTrackStatus(AgentName.PROMPT_GENERATION, AgentStatus.RUNNING, "Engineering prompt...");
                  const agentTaskDescription = "Summarize the text, extract key named entities, determine the overall sentiment, and list the top 5 relevant keywords.";
                  const dynamicInstructions = await generatePromptForRAG(textToAnalyze, agentTaskDescription);
                  updateAndTrackStatus(AgentName.PROMPT_GENERATION, AgentStatus.COMPLETED, "Prompt generated");
                  
                  updateAndTrackStatus(AgentName.TEXTUAL_ANALYSIS, AgentStatus.RUNNING, "Analyzing text...");
                  const textualResult = await performTextualAnalysis(textToAnalyze, dynamicInstructions);
                  updateAndTrackStatus(AgentName.TEXTUAL_ANALYSIS, AgentStatus.COMPLETED, "Summary and entities extracted");
                  return { textual: textualResult };
              })();
              analysisPromises.push(textualPromise);
              
              const emotionPromise = (async (): Promise<Partial<AnalysisResults>> => {
                  updateAndTrackStatus(AgentName.EMOTION_ANALYSIS, AgentStatus.RUNNING, "Analyzing emotional tone...");
                  const emotionResult = await performEmotionAnalysis(textToAnalyze);
                  updateAndTrackStatus(AgentName.EMOTION_ANALYSIS, AgentStatus.COMPLETED, `Emotion: ${emotionResult.dominant_emotion}`);
                  return { emotion: emotionResult };
              })();
              analysisPromises.push(emotionPromise);
          } else {
              updateAndTrackStatus(AgentName.PROMPT_GENERATION, AgentStatus.SKIPPED, "No text for prompt");
              updateAndTrackStatus(AgentName.TEXTUAL_ANALYSIS, AgentStatus.SKIPPED, "No text to analyze");
              updateAndTrackStatus(AgentName.EMOTION_ANALYSIS, AgentStatus.SKIPPED, "No text to analyze");
          }

          // Visual Analysis Promise
          if (imageData || videoFile) {
              const visualPromise = (async (): Promise<Partial<AnalysisResults>> => {
                  if (imageData) {
                      updateAndTrackStatus(AgentName.VISUAL_ANALYSIS, AgentStatus.RUNNING, "Analyzing uploaded image...");
                      const visualResult = await performVisualAnalysis(imageData);
                      updateAndTrackStatus(AgentName.VISUAL_ANALYSIS, AgentStatus.COMPLETED, "Image analysis complete");
                      return { visual: visualResult };
                  } else if (videoFile) {
                      updateAndTrackStatus(AgentName.VISUAL_ANALYSIS, AgentStatus.RUNNING, "Extracting frames from video...");
                      const frames = await extractFramesFromVideo(videoFile, 5);
                      updateAndTrackStatus(AgentName.VISUAL_ANALYSIS, AgentStatus.RUNNING, "Analyzing video frames...");
                      const visualResult = await performVisualAnalysis(frames);
                      updateAndTrackStatus(AgentName.VISUAL_ANALYSIS, AgentStatus.COMPLETED, "Video analysis complete");
                      return { visual: visualResult };
                  }
                  return {};
              })();
              analysisPromises.push(visualPromise);
          } else {
              updateAndTrackStatus(AgentName.VISUAL_ANALYSIS, AgentStatus.SKIPPED, "No visual media uploaded");
          }
      }

      // Source Intelligence runs in both modes
      if (currentAnalysisResults.ingestion?.domain) {
          const sourcePromise = (async (): Promise<Partial<AnalysisResults>> => {
              updateAndTrackStatus(AgentName.SOURCE_INTELLIGENCE, AgentStatus.RUNNING, "Verifying source credibility...");
              const sourceResult = await performSourceIntelligence(currentAnalysisResults.ingestion!.domain);
              updateAndTrackStatus(AgentName.SOURCE_INTELLIGENCE, AgentStatus.COMPLETED, `Credibility: ${sourceResult.source_validity}`);
              
              const MISINFORMATION_THRESHOLD = 40;
              if (sourceResult.trust_score < MISINFORMATION_THRESHOLD) {
                try {
                  await addMisinformationRecord({
                    domain: currentAnalysisResults.ingestion!.domain,
                    url: submittedUrl,
                    trustScore: sourceResult.trust_score,
                    timestamp: Date.now(),
                  });
                } catch (e) {
                  console.error("Failed to save misinformation record:", e);
                }
              }
              return { source: sourceResult };
          })();
          analysisPromises.push(sourcePromise);
      } else {
          updateAndTrackStatus(AgentName.SOURCE_INTELLIGENCE, AgentStatus.SKIPPED, "No domain to verify");
      }
      
      const parallelResults = await Promise.all(analysisPromises);
      const mergedResults = parallelResults.reduce((acc, res) => ({ ...acc, ...res }), {});
      currentAnalysisResults = { ...currentAnalysisResults, ...mergedResults };
      setAnalysisResults(currentAnalysisResults);

      // --- STAGE 3: FINAL SYNTHESIS ---
      if (!currentAnalysisResults.ingestion && !imageData && !videoFile) {
        throw new Error("No data available to generate a brief. Provide a URL, image, or text.");
      }
      
      let fullReport = '';
      if (scanMode === 'full') {
        updateAndTrackStatus(AgentName.FINAL_SYNTHESIS, AgentStatus.RUNNING, "Generating final brief...");
        const reportStream = generateFinalBrief(currentAnalysisResults);
        setFinalReport(''); 
        for await (const chunk of reportStream) {
          fullReport += chunk;
          setFinalReport(prev => (prev ?? '') + chunk);
        }
      } else { // Quick Scan: Generate a simple summary
        const { source } = currentAnalysisResults;
        if(source) {
            fullReport = `## Source Credibility Report\n\n**Overall Validity:** **${source.source_validity}** (Trust Score: ${source.trust_score}/100)\n\n**Justification:** ${source.source_validity_explanation}\n\n### Key Evidence\n${source.evidence.map(e => `* **[${e.finding}]** ${e.description}`).join('\n')}`;
        } else {
            fullReport = `## Source Credibility Report\n\nNo source information was available to analyze for this input.`;
        }
        setFinalReport(fullReport);
      }
      
      updateAndTrackStatus(AgentName.FINAL_SYNTHESIS, AgentStatus.COMPLETED, "Brief generated successfully");
      
      const newHistoryItem: HistoryItem = {
        id: new Date().toISOString(),
        url: submittedUrl || (textInput ? "Direct Text Input" : (imageFile ? imageFile.name : videoFile!.name)),
        report: fullReport,
        timestamp: new Date().toISOString(),
        pipelineState: currentPipelineState,
        analysisResults: currentAnalysisResults,
        isQuickScan: scanMode === 'quick',
      };

      await saveReport(newHistoryItem); // Save to global DB
      await calculateTrendingTopics(); // Recalculate after new report is saved

      setActiveAnalysisId(newHistoryItem.id);
      // Save to Firestore
      try {
        await addHistoryItem(firebaseUserId, newHistoryItem);
      } catch (error) {
        console.error("Failed to save history item to Firestore:", error);
      }
      // Update local state
      setHistory(prevHistory => [newHistoryItem, ...prevHistory]);

      // Initialize chat session after report is generated
      const session = startFollowUpChat(fullReport);
      setChatSession(session);
      setChatMessages([{ role: 'model', content: "I've generated the brief. What specific details would you like to explore?" }]);

      // Fetch existing comments if any
      if (newHistoryItem.url && newHistoryItem.url.startsWith('http')) {
        setIsCommentLoading(true);
        try {
          const fetchedComments = await getCommentsByUrl(newHistoryItem.url);
          setComments(fetchedComments);
        } finally {
          setIsCommentLoading(false);
        }
      }


    } catch (err) {
      console.error("Pipeline Error:", err);
      const friendlyMessage = getFriendlyErrorMessage(err);
      
      const runningAgentEntry = Object.entries(currentPipelineState).find(([, val]) => val.status === AgentStatus.RUNNING);
      const failedAgentName = runningAgentEntry ? runningAgentEntry[0] as AgentName : null;

      let userFacingError;

      if (failedAgentName) {
        updateAndTrackStatus(failedAgentName, AgentStatus.ERROR, friendlyMessage);

        switch (failedAgentName) {
          case AgentName.CONTENT_INGESTION:
            userFacingError = `Content Ingestion failed: ${friendlyMessage}. Please check if the URL is correct and publicly accessible.`;
            break;
          case AgentName.PROMPT_GENERATION:
            userFacingError = `Prompt Generation failed: The model could not create a dynamic prompt. Details: ${friendlyMessage}`;
            break;
          case AgentName.TEXTUAL_ANALYSIS:
            userFacingError = `Textual Analysis failed: The content from the source might be malformed or empty. Details: ${friendlyMessage}`;
            break;
          case AgentName.EMOTION_ANALYSIS:
            userFacingError = `Emotion Analysis failed: The model could not determine the emotional tone of the content. Details: ${friendlyMessage}`;
            break;
          case AgentName.VISUAL_ANALYSIS:
            userFacingError = `Visual Analysis failed: The uploaded media might be corrupted or in an unsupported format. Details: ${friendlyMessage}`;
            break;
          case AgentName.SOURCE_INTELLIGENCE:
            userFacingError = `Source Intelligence failed: The model could not verify the source's credibility, which can happen with new or obscure domains. Details: ${friendlyMessage}`;
            break;
          case AgentName.FINAL_SYNTHESIS:
            userFacingError = `Final Synthesis failed: The model could not generate a brief from the collected data. Details: ${friendlyMessage}`;
            break;
          default:
            userFacingError = `An error occurred during the '${failedAgentName}' step. Details: ${friendlyMessage}`;
            break;
        }
      } else {
        userFacingError = `Pipeline failed: ${friendlyMessage}`;
      }
      
      setError(userFacingError);

    } finally {
      setIsLoading(false);
    }
  }, [firebaseUserId, calculateTrendingTopics]); 
  
  const handleAddRating = async (url: string, rating: number) => {
    if (!url || !url.startsWith('http')) return;
    
    await addRating(url, rating, firebaseUserId);
    setRatedUrls(prev => new Set(prev).add(url)); // Track that this URL has been rated in this session
    await calculateTrendingTopics(); // Recalculate trends after rating
  };

  const handleAddComment = async (text: string) => {
    const activeUrl = url; // Use the URL from the current state
    if (!activeUrl || !activeUrl.startsWith('http')) {
        console.error("Cannot add comment to a non-URL based report.");
        return;
    }
    
    const newComment: Comment = {
        id: new Date().toISOString(),
        author: currentUser,
        text,
        timestamp: new Date().toISOString(),
    };

    // Optimistic update
    setComments(prev => [...prev, newComment]);

    try {
        await addComment(activeUrl, newComment, firebaseUserId);
        await calculateTrendingTopics(); // Recalculate trends after comment
    } catch (e) {
        console.error("Failed to save comment:", e);
        // Revert optimistic update on error
        setComments(prev => prev.filter(c => c.id !== newComment.id));
        // You might want to show an error to the user here
    }
  };
  
  const handleSendChatMessage = async (message: string) => {
    if (!chatSession || isChatLoading) return;

    setIsChatLoading(true);
    const userMessage: ChatMessage = { role: 'user', content: message };
    setChatMessages(prev => [...prev, userMessage]);

    try {
        const stream = await chatSession.sendMessageStream({ message });
        
        let modelResponse = '';
        setChatMessages(prev => [...prev, { role: 'model', content: '' }]);

        for await (const chunk of stream) {
            modelResponse += chunk.text;
            setChatMessages(prev => {
                const newMessages = [...prev];
                const lastMessage = newMessages[newMessages.length - 1];
                if (lastMessage && lastMessage.role === 'model') {
                    lastMessage.content = modelResponse;
                }
                return newMessages;
            });
        }

    } catch (err) {
        console.error("Chat Error:", err);
        const friendlyMessage = getFriendlyErrorMessage(err);
        setChatMessages(prev => {
            const newMessages = [...prev];
            const lastMessage = newMessages[newMessages.length - 1];
            if (lastMessage && lastMessage.role === 'model') {
                lastMessage.content = `Sorry, an error occurred: ${friendlyMessage}`;
            }
            return newMessages;
        });
    } finally {
        setIsChatLoading(false);
    }
  };

  const renderContent = () => {
    const activeHistoryItem = history.find(h => h.id === activeAnalysisId);
    switch (view) {
      case 'settings':
        return (
            <SettingsPage
                currentUser={currentUser}
                onLogout={onLogout}
                onClearHistory={handleClearHistory}
                onUpdatePassword={handleUpdatePassword}
                onDeleteAccount={handleDeleteAccount}
                onBack={() => setView('analysis')}
            />
        );
      case 'trending':
        return (
            <TrendingPage
                topics={trendingTopics}
                onSelectItem={handleSelectHistory}
                onBack={() => setView('analysis')}
            />
        );
      case 'comparison':
        return (
          <ComparisonReportDisplay
            comparisonBrief={comparisonReport}
            originalReports={history.filter(item => selectedHistoryIds.includes(item.id))}
            onBack={() => {
              setView('analysis');
              setSelectedHistoryIds([]);
              handleNewAnalysis();
            }}
          />
        );
      case 'analysis':
      default:
        return (
           <>
            <header className="text-center mb-8">
              <div className="inline-block p-3 bg-brand-surface border border-brand-border rounded-full mb-4 shadow-lg">
                  <ShieldCheckIcon className="w-10 h-10 text-brand-accent" />
              </div>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-brand-text-primary">
                  Trustle
              </h1>
              <p className="text-lg text-brand-text-secondary mt-2 max-w-2xl mx-auto">
                Your Digital Shield Against Misinformation
              </p>
            </header>
            
            <main>
                <URLInput onSubmit={handleRunPipeline} isLoading={isLoading} />
                
                {isCachedReport && cachedReportTimestamp && (
                    <div className="max-w-3xl mx-auto my-4 p-4 bg-sky-900/50 border border-brand-accent text-brand-text-primary rounded-lg flex items-start gap-4" role="status">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                           <path strokeLinecap="round" strokeLinejoin="round" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
                        </svg>
                        <div>
                            <p className="font-bold">Retrieved from Global Database</p>
                            <p className="text-sm">This report was generated on {new Date(cachedReportTimestamp).toLocaleString()}. You can re-run the analysis to check for updates.</p>
                        </div>
                    </div>
                )}

                {misinformationWarning && (
                    <div className="max-w-3xl mx-auto my-4 p-4 bg-yellow-900/50 border border-brand-warning text-brand-warning rounded-lg flex items-start gap-4" role="alert">
                        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                        </svg>
                        <div>
                            <p className="font-bold">Déjà Vu Warning</p>
                            <p className="text-sm">You've previously analyzed this source (<span className="font-semibold">{misinformationWarning.domain}</span>) and found it to be unreliable.</p>
                            <p className="text-xs mt-2">Logged on {new Date(misinformationWarning.timestamp).toLocaleDateString()} with a trust score of {misinformationWarning.trustScore}/100.</p>
                        </div>
                        <button onClick={() => setMisinformationWarning(null)} className="ml-auto p-1 -mt-2 -mr-2 text-brand-warning/70 hover:text-brand-warning" aria-label="Dismiss warning">
                            <XMarkIcon className="w-5 h-5" />
                        </button>
                    </div>
                )}

                {(isLoading || finalReport || error) && (
                    <AgentPipeline pipelineState={pipelineState} analysisResults={analysisResults} />
                )}
                
                {error && (
                    <div className="max-w-4xl mx-auto my-4 p-4 bg-red-900/50 border border-brand-error text-brand-error rounded-lg">
                        <p className="font-bold">Error</p>
                        <p>{error}</p>
                    </div>
                )}

                {finalReport && !isLoading && (
                    <ReportDisplay
                        report={finalReport}
                        url={url}
                        analysisResults={analysisResults}
                        pipelineState={pipelineState}
                        isQuickScan={activeHistoryItem?.isQuickScan}
                        onAddRating={handleAddRating}
                        hasRated={ratedUrls.has(url)}
                    />
                )}
                
                {finalReport && !isLoading && url && url.startsWith('http') && (
                  <CommentsSection 
                    comments={comments}
                    currentUser={currentUser}
                    onAddComment={handleAddComment}
                    isLoading={isCommentLoading}
                  />
                )}

                {finalReport && !isLoading && chatSession && (
                  <FollowUpChat
                    messages={chatMessages}
                    onSendMessage={handleSendChatMessage}
                    isLoading={isChatLoading}
                  />
                )}
            </main>
          </>
        );
    }
  };


  return (
    <div className="bg-brand-bg font-body flex flex-col md:flex-row md:h-screen md:overflow-hidden relative isolate">
      <DynamicBackground />
      <HistorySidebar 
        history={history} 
        onSelectItem={handleSelectHistory} 
        onClearHistory={() => {
            if (window.confirm("Are you sure you want to clear all analysis history? This action cannot be undone.")) {
                handleClearHistory();
            }
        }}
        onNewAnalysis={handleNewAnalysis}
        activeItemId={activeAnalysisId}
        currentUser={currentUser}
        onLogout={onLogout}
        isCompareMode={isCompareMode}
        onToggleCompareMode={handleToggleCompareMode}
        selectedIds={selectedHistoryIds}
        onSelectItemForCompare={handleSelectItemForCompare}
        onRunComparison={handleRunComparison}
        isComparing={isComparing}
        onNavigateToSettings={handleNavigateToSettings}
        onNavigateToTrending={handleNavigateToTrending}
      />
      <div className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto">
        {renderContent()}
      </div>
    </div>
  );
};

export default App;