import { useState, useRef, useEffect, useCallback } from "react";
import { Mic, MicOff, Send, Loader2, ArrowLeft, MessageCircle, Volume2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import axios from "axios";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const FILLER_WORDS = ["um", "uh", "like", "you know", "basically", "actually", "so", "well", "i mean", "kind of", "sort of"];

export default function CommunicationPage() {
  const [view, setView] = useState("menu"); // menu | practice | interview
  const [recording, setRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [fillerCount, setFillerCount] = useState(0);
  const [fillerDetails, setFillerDetails] = useState({});
  const [tips, setTips] = useState(null);
  const [loadingTips, setLoadingTips] = useState(false);

  // Interview states
  const [interviewQuestions, setInterviewQuestions] = useState([]);
  const [currentQIndex, setCurrentQIndex] = useState(0);
  const [interviewTranscripts, setInterviewTranscripts] = useState({});
  const [interviewResults, setInterviewResults] = useState(null);
  const [evaluating, setEvaluating] = useState(false);
  const [loadingQuestions, setLoadingQuestions] = useState(false);

  const recognitionRef = useRef(null);
  const wordCountRef = useRef(0);

  // Speech Recognition setup
  const startRecording = useCallback(() => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("Speech Recognition not supported in this browser");
      return;
    }
    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event) => {
      let fullTranscript = "";
      for (let i = 0; i < event.results.length; i++) {
        fullTranscript += event.results[i][0].transcript;
      }
      setTranscript(fullTranscript);
      analyzeFillers(fullTranscript);
      wordCountRef.current = fullTranscript.split(/\s+/).length;
    };

    recognition.onerror = () => {
      setRecording(false);
    };

    recognition.start();
    recognitionRef.current = recognition;
    setRecording(true);
  }, []);

  const stopRecording = useCallback(() => {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setRecording(false);
  }, []);

  const analyzeFillers = (text) => {
    const lower = text.toLowerCase();
    let count = 0;
    const details = {};
    FILLER_WORDS.forEach(fw => {
      const regex = new RegExp(`\\b${fw}\\b`, 'gi');
      const matches = lower.match(regex);
      if (matches) {
        count += matches.length;
        details[fw] = matches.length;
      }
    });
    setFillerCount(count);
    setFillerDetails(details);
  };

  const loadTips = async () => {
    setLoadingTips(true);
    try {
      const res = await axios.post(`${API}/communication/tips`);
      setTips(res.data.tips);
    } catch {
      toast.error("Failed to load tips");
    }
    setLoadingTips(false);
  };

  // Interview flow
  const startInterview = async () => {
    setLoadingQuestions(true);
    setView("interview");
    setCurrentQIndex(0);
    setInterviewTranscripts({});
    setInterviewResults(null);
    try {
      const res = await axios.get(`${API}/interview/questions`);
      let qs = res.data.questions;
      if (typeof qs === "string") {
        try {
          const cleaned = qs.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
          qs = JSON.parse(cleaned);
        } catch { qs = []; }
      }
      setInterviewQuestions(Array.isArray(qs) ? qs : []);
    } catch {
      toast.error("Failed to load interview questions");
      setInterviewQuestions([]);
    }
    setLoadingQuestions(false);
  };

  const saveTranscriptAndNext = () => {
    stopRecording();
    setInterviewTranscripts(prev => ({ ...prev, [currentQIndex]: transcript }));
    setTranscript("");
    setFillerCount(0);
    setFillerDetails({});
    if (currentQIndex < interviewQuestions.length - 1) {
      setCurrentQIndex(prev => prev + 1);
    }
  };

  const submitInterview = async () => {
    stopRecording();
    // Save current transcript
    const allTranscripts = { ...interviewTranscripts, [currentQIndex]: transcript };
    setEvaluating(true);
    try {
      const results = [];
      for (let i = 0; i < interviewQuestions.length; i++) {
        const t = allTranscripts[i] || "";
        if (t.trim()) {
          const res = await axios.post(`${API}/interview/evaluate`, {
            question: interviewQuestions[i],
            transcript: t,
            filler_words: fillerCount,
            speech_speed: "normal",
          });
          results.push({ question: interviewQuestions[i], ...res.data });
        }
      }
      setInterviewResults(results);
      await axios.post(`${API}/progress/update`, { action: "interview_complete", xp_earned: 50 });
      toast.success("+50 XP earned for completing the interview!");
    } catch {
      toast.error("Failed to evaluate interview");
    }
    setEvaluating(false);
  };

  // --- MENU VIEW ---
  if (view === "menu") {
    return (
      <div data-testid="communication-page" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <span className="text-xs font-accent font-semibold text-[#00FF94] tracking-widest uppercase">Module 3</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold mt-1" style={{ fontFamily: 'Outfit' }}>Communication Studio</h1>
          <p className="text-zinc-400 mt-2">Practice professional speech, detect filler words, and ace AI mock interviews</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Speech Practice */}
          <button
            data-testid="start-practice-btn"
            onClick={() => { setView("practice"); loadTips(); }}
            className="section-card glass-card p-8 text-left group"
          >
            <div className="w-14 h-14 rounded-xl bg-[#00FF94]/10 flex items-center justify-center mb-4 border border-white/10">
              <Volume2 className="w-7 h-7 text-[#00FF94]" />
            </div>
            <h3 className="text-xl font-bold mb-2" style={{ fontFamily: 'Outfit' }}>Speech Practice</h3>
            <p className="text-sm text-zinc-400">Practice speaking clearly. Get real-time filler word detection and communication tips.</p>
          </button>

          {/* AI Interview */}
          <button
            data-testid="start-interview-btn"
            onClick={startInterview}
            className="section-card glass-card p-8 text-left group"
          >
            <div className="w-14 h-14 rounded-xl bg-[#00F0FF]/10 flex items-center justify-center mb-4 border border-white/10">
              <MessageCircle className="w-7 h-7 text-[#00F0FF]" />
            </div>
            <h3 className="text-xl font-bold mb-2" style={{ fontFamily: 'Outfit' }}>AI Mock Interview</h3>
            <p className="text-sm text-zinc-400">Face 5 real interview questions. Speak your answers and get AI-scored feedback.</p>
          </button>
        </div>
      </div>
    );
  }

  // --- PRACTICE VIEW ---
  if (view === "practice") {
    return (
      <div data-testid="speech-practice" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button data-testid="practice-back-btn" onClick={() => { setView("menu"); stopRecording(); }} className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h2 className="text-2xl font-bold mb-6" style={{ fontFamily: 'Outfit' }}>Speech Practice</h2>

        {/* Recording Area */}
        <div className="glass-card p-8 text-center mb-6">
          <button
            data-testid="record-btn"
            onClick={recording ? stopRecording : startRecording}
            className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 transition-all ${
              recording
                ? "bg-[#FF003C]/20 border-2 border-[#FF003C] animate-pulse-glow"
                : "bg-[#00FF94]/10 border-2 border-[#00FF94] hover:bg-[#00FF94]/20"
            }`}
          >
            {recording ? (
              <MicOff className="w-8 h-8 text-[#FF003C]" />
            ) : (
              <Mic className="w-8 h-8 text-[#00FF94]" />
            )}
          </button>
          <p className="text-sm text-zinc-400">
            {recording ? (
              <span className="flex items-center justify-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#FF003C] recording-dot" />
                Recording... Click to stop
              </span>
            ) : "Click to start recording"}
          </p>

          {recording && (
            <div className="flex items-center justify-center gap-1 mt-4">
              {[...Array(12)].map((_, i) => (
                <div key={i} className="wave-bar" style={{ animationDelay: `${i * 0.1}s` }} />
              ))}
            </div>
          )}
        </div>

        {/* Transcript */}
        {transcript && (
          <div className="glass-card p-6 mb-6">
            <h3 className="text-sm font-semibold text-zinc-500 uppercase tracking-wider mb-2">Your Speech</h3>
            <p className="text-sm text-zinc-300 leading-relaxed">{transcript}</p>
          </div>
        )}

        {/* Filler Analysis */}
        {fillerCount > 0 && (
          <div className="glass-card p-6 mb-6 border-[#FFD600]/20" data-testid="filler-analysis">
            <h3 className="text-sm font-semibold text-[#FFD600] uppercase tracking-wider mb-3">Filler Words Detected: {fillerCount}</h3>
            <div className="flex flex-wrap gap-2">
              {Object.entries(fillerDetails).map(([word, count]) => (
                <span key={word} className="px-3 py-1 rounded-full bg-[#FFD600]/10 border border-[#FFD600]/30 text-xs text-[#FFD600] font-medium">
                  &quot;{word}&quot; x{count}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Tips */}
        {loadingTips ? (
          <div className="flex items-center gap-2 text-zinc-400 justify-center py-6">
            <Loader2 className="w-5 h-5 animate-spin" />
            Loading tips...
          </div>
        ) : tips && (
          <div className="glass-card p-6" data-testid="comm-tips">
            <h3 className="text-sm font-semibold text-zinc-500 uppercase tracking-wider mb-3">Communication Tips</h3>
            <pre className="text-sm text-zinc-300 whitespace-pre-wrap">{typeof tips === "string" ? tips : JSON.stringify(tips, null, 2)}</pre>
          </div>
        )}
      </div>
    );
  }

  // --- INTERVIEW VIEW ---
  return (
    <div data-testid="interview-page" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button data-testid="interview-back-btn" onClick={() => { setView("menu"); stopRecording(); }} className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      {loadingQuestions ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="w-10 h-10 text-[#00F0FF] animate-spin mb-4" />
          <p className="text-zinc-400">Preparing interview questions...</p>
        </div>
      ) : interviewResults ? (
        /* Results */
        <div data-testid="interview-results">
          <h2 className="text-2xl font-bold mb-6" style={{ fontFamily: 'Outfit' }}>Interview Results</h2>
          <div className="space-y-6">
            {interviewResults.map((r, i) => {
              let evalData = r.evaluation;
              if (typeof evalData === "string") {
                try {
                  const cleaned = evalData.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
                  evalData = JSON.parse(cleaned);
                } catch { /* keep string */ }
              }
              return (
                <div key={i} className="glass-card p-6 animate-slide-up" style={{ animationDelay: `${i * 0.1}s` }}>
                  <p className="text-sm font-medium text-[#00F0FF] mb-2">Q{i + 1}: {r.question}</p>
                  {typeof evalData === "object" && evalData ? (
                    <div>
                      <div className="grid grid-cols-3 gap-3 mb-4">
                        <ScoreCard label="Clarity" score={evalData.clarity_score} color="#00F0FF" />
                        <ScoreCard label="Confidence" score={evalData.confidence_score} color="#7000FF" />
                        <ScoreCard label="Professional" score={evalData.professionalism_score} color="#00FF94" />
                      </div>
                      {evalData.feedback && <p className="text-sm text-zinc-300 mb-2">{evalData.feedback}</p>}
                      {evalData.improvements?.length > 0 && (
                        <ul className="text-sm text-zinc-400 space-y-1">
                          {evalData.improvements.map((imp, j) => <li key={j}>- {imp}</li>)}
                        </ul>
                      )}
                      {evalData.sample_answer && (
                        <div className="mt-3 p-3 rounded-lg bg-[#00FF94]/5 border border-[#00FF94]/20">
                          <p className="text-xs text-[#00FF94] uppercase tracking-wider mb-1">Ideal Answer</p>
                          <p className="text-sm text-zinc-300">{evalData.sample_answer}</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <pre className="text-sm text-zinc-300 whitespace-pre-wrap">{typeof evalData === "string" ? evalData : JSON.stringify(evalData, null, 2)}</pre>
                  )}
                </div>
              );
            })}
          </div>
          <Button
            data-testid="retry-interview-btn"
            onClick={startInterview}
            className="mt-6 bg-[#00F0FF] text-black font-bold uppercase tracking-wider"
          >
            <RefreshCw className="w-4 h-4 mr-2" /> Try Again
          </Button>
        </div>
      ) : interviewQuestions.length > 0 ? (
        /* Interview in Progress */
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold" style={{ fontFamily: 'Outfit' }}>AI Mock Interview</h2>
            <span className="font-accent text-sm text-zinc-400">
              {currentQIndex + 1} / {interviewQuestions.length}
            </span>
          </div>

          {/* Progress */}
          <div className="flex gap-1 mb-6">
            {interviewQuestions.map((_, i) => (
              <div
                key={i}
                className={`h-1 flex-1 rounded-full ${
                  i < currentQIndex ? "bg-[#00FF94]" : i === currentQIndex ? "bg-[#00F0FF]" : "bg-zinc-800"
                }`}
              />
            ))}
          </div>

          {/* Question */}
          <div className="glass-card p-6 mb-6">
            <p className="text-xs text-[#00F0FF] uppercase tracking-wider mb-2">Question {currentQIndex + 1}</p>
            <p className="text-lg font-medium">{interviewQuestions[currentQIndex]}</p>
          </div>

          {/* Recording */}
          <div className="glass-card p-6 text-center mb-6">
            <button
              data-testid="interview-record-btn"
              onClick={recording ? stopRecording : startRecording}
              className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-3 transition-all ${
                recording
                  ? "bg-[#FF003C]/20 border-2 border-[#FF003C] animate-pulse-glow"
                  : "bg-[#00F0FF]/10 border-2 border-[#00F0FF] hover:bg-[#00F0FF]/20"
              }`}
            >
              {recording ? <MicOff className="w-6 h-6 text-[#FF003C]" /> : <Mic className="w-6 h-6 text-[#00F0FF]" />}
            </button>
            <p className="text-xs text-zinc-500">{recording ? "Recording... Tap to stop" : "Tap to record your answer"}</p>
            {recording && (
              <div className="flex items-center justify-center gap-1 mt-3">
                {[...Array(8)].map((_, i) => <div key={i} className="wave-bar" style={{ animationDelay: `${i * 0.12}s` }} />)}
              </div>
            )}
          </div>

          {/* Transcript */}
          {transcript && (
            <div className="glass-card p-4 mb-4">
              <p className="text-xs text-zinc-500 mb-1">Your Answer:</p>
              <p className="text-sm text-zinc-300">{transcript}</p>
            </div>
          )}

          {/* Or type answer */}
          <div className="mb-6">
            <p className="text-xs text-zinc-500 mb-2">Or type your answer:</p>
            <Textarea
              data-testid="interview-text-input"
              value={transcript}
              onChange={e => { setTranscript(e.target.value); analyzeFillers(e.target.value); }}
              placeholder="Type your response..."
              className="bg-black/50 border-white/10 text-sm"
              rows={3}
            />
          </div>

          {/* Actions */}
          <div className="flex gap-3">
            {currentQIndex < interviewQuestions.length - 1 ? (
              <Button
                data-testid="next-question-btn"
                onClick={saveTranscriptAndNext}
                className="bg-[#00F0FF] text-black font-bold uppercase tracking-wider"
              >
                Next Question <ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            ) : (
              <Button
                data-testid="finish-interview-btn"
                onClick={submitInterview}
                disabled={evaluating}
                className="bg-[#00FF94] text-black font-bold uppercase tracking-wider"
              >
                {evaluating ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
                Submit Interview
              </Button>
            )}
          </div>
        </div>
      ) : (
        <p className="text-zinc-500 text-center py-20">No questions available. Please try again.</p>
      )}
    </div>
  );
}

function ScoreCard({ label, score, color }) {
  return (
    <div className="text-center p-3 rounded-xl bg-black/40 border border-white/5">
      <p className="font-accent text-2xl font-bold" style={{ color }}>{score || "-"}</p>
      <p className="text-xs text-zinc-500 mt-0.5">/10</p>
      <p className="text-xs text-zinc-500">{label}</p>
    </div>
  );
}

function ChevronRight2({ className }) {
  return <ChevronRight className={className} />;
}
