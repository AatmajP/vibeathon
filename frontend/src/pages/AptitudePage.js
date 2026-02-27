import { useState, useEffect } from "react";
import { Brain, Play, CheckCircle2, XCircle, Loader2, ChevronRight, ArrowLeft, BookOpen, Calculator, BarChart3 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { aptitudeTopics } from "@/data/aptitudeData";
import axios from "axios";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const iconMap = { Calculator, Brain, BookOpen, BarChart3 };

export default function AptitudePage() {
  const [view, setView] = useState("topics"); // topics | learn | quiz
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [quizData, setQuizData] = useState(null);
  const [answers, setAnswers] = useState({});
  const [submitted, setSubmitted] = useState(false);
  const [quizResult, setQuizResult] = useState(null);
  const [loading, setLoading] = useState(false);
  const [parsedQuestions, setParsedQuestions] = useState([]);

  const selectTopic = (topic) => {
    setSelectedTopic(topic);
    setSelectedVideo(topic.videos[0]);
    setView("learn");
    setSubmitted(false);
    setAnswers({});
    setQuizResult(null);
  };

  const startQuiz = async (quizTopic) => {
    setLoading(true);
    setView("quiz");
    setSubmitted(false);
    setAnswers({});
    setQuizResult(null);
    try {
      const res = await axios.get(`${API}/quiz/${encodeURIComponent(quizTopic)}`);
      setQuizData(res.data);
      let qs = res.data.questions;
      if (typeof qs === "string") {
        try {
          const cleaned = qs.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
          qs = JSON.parse(cleaned);
        } catch { qs = []; }
      }
      setParsedQuestions(Array.isArray(qs) ? qs : []);
    } catch (e) {
      toast.error("Failed to generate quiz");
      setParsedQuestions([]);
    }
    setLoading(false);
  };

  const submitQuiz = async () => {
    let score = 0;
    parsedQuestions.forEach((q, i) => {
      if (answers[i] === q.correct) score++;
    });

    setSubmitted(true);
    try {
      const res = await axios.post(`${API}/quiz/submit`, {
        topic: selectedTopic?.title || "General",
        answers: { score, ...answers },
        total_questions: parsedQuestions.length,
      });
      setQuizResult(res.data);
      await axios.post(`${API}/progress/update`, { action: "quiz_complete", xp_earned: score * 10 });
      toast.success(`+${score * 10} XP earned!`);
    } catch (e) {
      toast.error("Failed to submit quiz");
    }
  };

  const goBack = () => {
    if (view === "quiz") { setView("learn"); }
    else { setView("topics"); setSelectedTopic(null); }
  };

  // --- TOPICS VIEW ---
  if (view === "topics") {
    return (
      <div data-testid="aptitude-page" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <span className="text-xs font-accent font-semibold text-[#7000FF] tracking-widest uppercase">Module 2</span>
          <h1 className="text-3xl sm:text-4xl font-extrabold mt-1" style={{ fontFamily: 'Outfit' }}>Aptitude Gym</h1>
          <p className="text-zinc-400 mt-2">Master quantitative, logical, verbal reasoning and data interpretation</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {aptitudeTopics.map((topic, i) => {
            const Icon = iconMap[topic.icon] || Brain;
            return (
              <button
                key={topic.id}
                data-testid={`topic-${topic.id}`}
                onClick={() => selectTopic(topic)}
                className="section-card glass-card p-6 text-left group animate-slide-up"
                style={{ animationDelay: `${i * 0.1}s` }}
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center border border-white/10" style={{ background: `${topic.color}15` }}>
                    <Icon className="w-6 h-6" style={{ color: topic.color }} />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-bold mb-1" style={{ fontFamily: 'Outfit' }}>{topic.title}</h3>
                    <p className="text-sm text-zinc-400 mb-3">{topic.description}</p>
                    <div className="flex items-center gap-4 text-xs text-zinc-500">
                      <span>{topic.videos.length} Videos</span>
                      <span>{topic.quizTopics.length} Quiz Topics</span>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-zinc-600 group-hover:text-white transition-colors" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  // --- LEARN VIEW ---
  if (view === "learn") {
    return (
      <div data-testid="aptitude-learn" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button data-testid="back-btn" onClick={goBack} className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Topics
        </button>
        <h2 className="text-2xl font-bold mb-6" style={{ fontFamily: 'Outfit', color: selectedTopic.color }}>{selectedTopic.title}</h2>

        {/* Video Player */}
        {selectedVideo && (
          <div className="mb-8">
            <div className="video-embed mb-4" data-testid="video-player">
              <iframe
                src={selectedVideo.url}
                title={selectedVideo.title}
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            </div>
            <h3 className="text-lg font-semibold">{selectedVideo.title}</h3>
            <p className="text-sm text-zinc-500">{selectedVideo.duration}</p>
          </div>
        )}

        {/* Video List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
          {selectedTopic.videos.map((vid, i) => (
            <button
              key={i}
              data-testid={`video-${i}`}
              onClick={() => setSelectedVideo(vid)}
              className={`glass-card p-4 text-left flex items-center gap-3 transition-all ${
                selectedVideo === vid ? "border-[#7000FF]/50 neon-purple" : "hover:border-white/20"
              }`}
            >
              <div className="w-10 h-10 rounded-lg bg-[#7000FF]/20 flex items-center justify-center flex-shrink-0">
                <Play className="w-4 h-4 text-[#7000FF]" />
              </div>
              <div>
                <p className="text-sm font-medium">{vid.title}</p>
                <p className="text-xs text-zinc-500">{vid.duration}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Quiz Topics */}
        <h3 className="text-lg font-semibold mb-4" style={{ fontFamily: 'Outfit' }}>Take a Quiz</h3>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {selectedTopic.quizTopics.map((qt, i) => (
            <Button
              key={i}
              data-testid={`quiz-topic-${i}`}
              onClick={() => startQuiz(qt)}
              variant="outline"
              className="border-white/10 text-zinc-300 hover:border-[#7000FF]/50 hover:bg-[#7000FF]/10 hover:text-white"
            >
              {qt}
            </Button>
          ))}
        </div>
      </div>
    );
  }

  // --- QUIZ VIEW ---
  return (
    <div data-testid="aptitude-quiz" className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <button data-testid="quiz-back-btn" onClick={goBack} className="flex items-center gap-2 text-sm text-zinc-400 hover:text-white mb-6 transition-colors">
        <ArrowLeft className="w-4 h-4" /> Back to Learning
      </button>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-20">
          <Loader2 className="w-10 h-10 text-[#7000FF] animate-spin mb-4" />
          <p className="text-zinc-400">Generating quiz questions with AI...</p>
        </div>
      ) : parsedQuestions.length > 0 ? (
        <div>
          <h2 className="text-2xl font-bold mb-6" style={{ fontFamily: 'Outfit' }}>Quiz Time</h2>
          <div className="space-y-6">
            {parsedQuestions.map((q, qi) => (
              <div key={qi} className="glass-card p-5 animate-slide-up" style={{ animationDelay: `${qi * 0.05}s` }}>
                <p className="text-sm font-medium mb-3">
                  <span className="font-accent text-[#00F0FF] mr-2">Q{qi + 1}.</span>
                  {q.question}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {q.options?.map((opt, oi) => {
                    let cls = "quiz-option";
                    if (submitted) {
                      if (oi === q.correct) cls += " correct";
                      else if (answers[qi] === oi) cls += " wrong";
                    } else if (answers[qi] === oi) {
                      cls += " selected";
                    }
                    return (
                      <button
                        key={oi}
                        data-testid={`q${qi}-opt${oi}`}
                        onClick={() => !submitted && setAnswers(prev => ({ ...prev, [qi]: oi }))}
                        disabled={submitted}
                        className={`${cls} p-3 rounded-xl border border-white/10 text-sm text-left`}
                      >
                        <span className="font-accent text-zinc-500 mr-2">{String.fromCharCode(65 + oi)}.</span>
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {submitted && q.explanation && (
                  <p className="mt-3 text-xs text-zinc-400 border-t border-white/5 pt-2">
                    {answers[qi] === q.correct ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-[#00FF94] inline mr-1" />
                    ) : (
                      <XCircle className="w-3.5 h-3.5 text-[#FF003C] inline mr-1" />
                    )}
                    {q.explanation}
                  </p>
                )}
              </div>
            ))}
          </div>

          {!submitted ? (
            <Button
              data-testid="submit-quiz-btn"
              onClick={submitQuiz}
              disabled={Object.keys(answers).length < parsedQuestions.length}
              className="mt-6 bg-[#7000FF] text-white font-bold uppercase tracking-wider hover:shadow-[0_0_20px_rgba(112,0,255,0.4)] disabled:opacity-50 w-full sm:w-auto px-8"
            >
              Submit Quiz
            </Button>
          ) : (
            <div className="mt-6 glass-card p-6" data-testid="quiz-result">
              <h3 className="text-lg font-bold mb-2" style={{ fontFamily: 'Outfit' }}>Results</h3>
              <div className="flex items-center gap-4 mb-4">
                <div className="font-accent text-4xl font-bold text-[#00F0FF]">
                  {quizResult?.score || 0}/{quizResult?.total || parsedQuestions.length}
                </div>
                <p className="text-sm text-zinc-400">
                  {(quizResult?.score / parsedQuestions.length * 100).toFixed(0)}% correct
                </p>
              </div>
              {quizResult?.analysis && (
                <div className="text-sm text-zinc-300 whitespace-pre-wrap">
                  {typeof quizResult.analysis === "string" ? quizResult.analysis : JSON.stringify(quizResult.analysis, null, 2)}
                </div>
              )}
            </div>
          )}
        </div>
      ) : (
        <p className="text-zinc-500 text-center py-20">No questions generated. Please try again.</p>
      )}
    </div>
  );
}
