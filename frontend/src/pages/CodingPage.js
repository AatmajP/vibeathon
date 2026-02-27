import { useState, useCallback } from "react";
import Editor from "@monaco-editor/react";
import { Play, Loader2, Sparkles, ChevronDown, Terminal, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { languages, defaultCode } from "@/data/aptitudeData";
import axios from "axios";
import { toast } from "sonner";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

export default function CodingPage() {
  const [selectedLang, setSelectedLang] = useState(languages[0]);
  const [code, setCode] = useState(defaultCode[languages[0].id]);
  const [stdin, setStdin] = useState("");
  const [problem, setProblem] = useState("");
  const [output, setOutput] = useState("");
  const [evaluation, setEvaluation] = useState(null);
  const [running, setRunning] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [showLangMenu, setShowLangMenu] = useState(false);
  const [activeTab, setActiveTab] = useState("output"); // output | evaluation

  const handleLangChange = useCallback((lang) => {
    setSelectedLang(lang);
    setCode(defaultCode[lang.id] || "");
    setShowLangMenu(false);
  }, []);

  const runCode = async () => {
    setRunning(true);
    setActiveTab("output");
    setOutput("Running...");
    try {
      const res = await axios.post(`${API}/code/execute`, {
        source_code: code,
        language_id: selectedLang.id,
        stdin,
      });
      const result = res.data.result;
      if (typeof result === "string") {
        try {
          const parsed = JSON.parse(result);
          setOutput(parsed.stdout || parsed.stderr || "No output");
        } catch {
          setOutput(result);
        }
      } else if (result.stdout) {
        setOutput(result.stdout || result.stderr || "No output");
      } else {
        setOutput(JSON.stringify(result, null, 2));
      }
      if (res.data.simulated) {
        toast.info("Code was simulated by AI (no Judge0 key configured)");
      }
    } catch (e) {
      setOutput("Error: " + (e.response?.data?.detail || e.message));
    }
    setRunning(false);
  };

  const evaluateCode = async () => {
    setEvaluating(true);
    setActiveTab("evaluation");
    setEvaluation(null);
    try {
      const res = await axios.post(`${API}/code/evaluate`, {
        code,
        language: selectedLang.name,
        problem_statement: problem || "General code evaluation",
        expected_behavior: "Correct output",
      });
      setEvaluation(res.data.evaluation);
      // Update progress
      await axios.post(`${API}/progress/update`, { action: "code_submit", xp_earned: 25 });
      toast.success("+25 XP earned!");
    } catch (e) {
      setEvaluation("Error: " + (e.response?.data?.detail || e.message));
    }
    setEvaluating(false);
  };

  const renderEvaluation = () => {
    if (!evaluation) return <p className="text-zinc-500 text-sm">Click &quot;AI Evaluate&quot; to get feedback</p>;
    if (typeof evaluation === "string") {
      try {
        const parsed = JSON.parse(evaluation);
        return <EvalDisplay data={parsed} />;
      } catch {
        return <pre className="text-sm text-zinc-300 whitespace-pre-wrap">{evaluation}</pre>;
      }
    }
    return <EvalDisplay data={evaluation} />;
  };

  return (
    <div data-testid="coding-page" className="h-[calc(100vh-80px)] flex flex-col lg:flex-row overflow-hidden">
      {/* Left: Editor */}
      <div className="w-full lg:w-2/3 flex flex-col border-r border-white/5">
        {/* Toolbar */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/5 bg-[#0A0A0A]">
          <div className="flex items-center gap-3">
            {/* Language selector */}
            <div className="relative">
              <button
                data-testid="language-selector"
                onClick={() => setShowLangMenu(!showLangMenu)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-zinc-800/60 border border-white/10 text-sm font-medium hover:border-white/20 transition-colors"
              >
                {selectedLang.label}
                <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
              </button>
              {showLangMenu && (
                <div className="absolute top-full left-0 mt-1 w-44 bg-[#0A0A0A] border border-white/10 rounded-lg overflow-hidden z-20 shadow-xl">
                  {languages.map(lang => (
                    <button
                      key={lang.id}
                      data-testid={`lang-${lang.name.toLowerCase()}`}
                      onClick={() => handleLangChange(lang)}
                      className={`w-full text-left px-4 py-2 text-sm hover:bg-white/5 transition-colors ${
                        selectedLang.id === lang.id ? "text-[#00F0FF]" : "text-zinc-300"
                      }`}
                    >
                      {lang.label}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              data-testid="reset-code-btn"
              onClick={() => setCode(defaultCode[selectedLang.id] || "")}
              className="p-1.5 rounded-lg text-zinc-500 hover:text-white hover:bg-white/5 transition-colors"
              title="Reset Code"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-2">
            <Button
              data-testid="run-code-btn"
              onClick={runCode}
              disabled={running}
              className="bg-[#00FF94] text-black font-bold text-xs uppercase tracking-wider hover:shadow-[0_0_15px_rgba(0,255,148,0.3)] disabled:opacity-50"
              size="sm"
            >
              {running ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Play className="w-4 h-4 mr-1" />}
              Run
            </Button>
            <Button
              data-testid="ai-evaluate-btn"
              onClick={evaluateCode}
              disabled={evaluating}
              className="bg-[#00F0FF] text-black font-bold text-xs uppercase tracking-wider hover:shadow-[0_0_15px_rgba(0,240,255,0.3)] disabled:opacity-50"
              size="sm"
            >
              {evaluating ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Sparkles className="w-4 h-4 mr-1" />}
              AI Evaluate
            </Button>
          </div>
        </div>

        {/* Problem Statement */}
        <div className="px-4 py-2 border-b border-white/5 bg-[#080808]">
          <input
            data-testid="problem-input"
            type="text"
            value={problem}
            onChange={e => setProblem(e.target.value)}
            placeholder="Describe the problem (optional for better AI feedback)..."
            className="w-full bg-transparent text-sm text-zinc-300 placeholder:text-zinc-600 outline-none"
          />
        </div>

        {/* Monaco Editor */}
        <div className="flex-1">
          <Editor
            height="100%"
            language={selectedLang.monacoId}
            value={code}
            onChange={v => setCode(v || "")}
            theme="vs-dark"
            options={{
              fontSize: 14,
              fontFamily: "'JetBrains Mono', monospace",
              minimap: { enabled: false },
              scrollBeyondLastLine: false,
              padding: { top: 16 },
              lineNumbers: "on",
              renderLineHighlight: "all",
              bracketPairColorization: { enabled: true },
            }}
          />
        </div>

        {/* Stdin */}
        <div className="border-t border-white/5 bg-[#0A0A0A]">
          <div className="px-4 py-2">
            <p className="text-xs text-zinc-500 mb-1 uppercase tracking-wider">Input (stdin)</p>
            <Textarea
              data-testid="stdin-input"
              value={stdin}
              onChange={e => setStdin(e.target.value)}
              placeholder="Enter input here..."
              className="h-16 bg-black/50 border-white/10 text-sm font-mono resize-none"
            />
          </div>
        </div>
      </div>

      {/* Right: Output + Evaluation */}
      <div className="w-full lg:w-1/3 flex flex-col bg-[#080808]">
        {/* Tabs */}
        <div className="flex border-b border-white/5">
          <button
            data-testid="tab-output"
            onClick={() => setActiveTab("output")}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
              activeTab === "output" ? "text-[#00FF94] border-b-2 border-[#00FF94]" : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            <Terminal className="w-4 h-4" />
            Output
          </button>
          <button
            data-testid="tab-evaluation"
            onClick={() => setActiveTab("evaluation")}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors flex items-center justify-center gap-2 ${
              activeTab === "evaluation" ? "text-[#00F0FF] border-b-2 border-[#00F0FF]" : "text-zinc-500 hover:text-zinc-300"
            }`}
          >
            <Sparkles className="w-4 h-4" />
            AI Eval
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4">
          {activeTab === "output" ? (
            <div data-testid="code-output">
              {running ? (
                <div className="flex items-center gap-2 text-zinc-400">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm">Executing...</span>
                </div>
              ) : output ? (
                <pre className="text-sm font-mono text-zinc-300 whitespace-pre-wrap">{output}</pre>
              ) : (
                <p className="text-sm text-zinc-500">Run your code to see output here</p>
              )}
            </div>
          ) : (
            <div data-testid="code-evaluation">
              {evaluating ? (
                <div className="flex items-center gap-2 text-zinc-400">
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span className="text-sm">Analyzing your code...</span>
                </div>
              ) : (
                renderEvaluation()
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function EvalDisplay({ data }) {
  const scores = data.scores || {};
  return (
    <div className="space-y-4">
      {/* Scores */}
      {scores && (
        <div className="grid grid-cols-3 gap-2">
          <ScoreBox label="Logic" score={scores.logic} color="#00F0FF" />
          <ScoreBox label="Optimize" score={scores.optimization} color="#7000FF" />
          <ScoreBox label="Quality" score={scores.code_quality} color="#00FF94" />
        </div>
      )}
      {data.correctness && (
        <Section title="Correctness" content={data.correctness} />
      )}
      {data.time_complexity && (
        <Section title="Time Complexity" content={data.time_complexity} />
      )}
      {data.space_complexity && (
        <Section title="Space Complexity" content={data.space_complexity} />
      )}
      {data.edge_cases?.length > 0 && (
        <div>
          <h4 className="text-xs uppercase tracking-wider text-zinc-500 mb-1">Edge Cases</h4>
          <ul className="space-y-1">
            {data.edge_cases.map((e, i) => (
              <li key={i} className="text-sm text-zinc-300 flex items-start gap-2">
                <span className="text-[#FFD600] mt-0.5">-</span>
                {e}
              </li>
            ))}
          </ul>
        </div>
      )}
      {data.improvements?.length > 0 && (
        <div>
          <h4 className="text-xs uppercase tracking-wider text-zinc-500 mb-1">Improvements</h4>
          <ul className="space-y-1">
            {data.improvements.map((imp, i) => (
              <li key={i} className="text-sm text-zinc-300 flex items-start gap-2">
                <span className="text-[#00F0FF] mt-0.5">+</span>
                {imp}
              </li>
            ))}
          </ul>
        </div>
      )}
      {data.roadmap && <Section title="Roadmap" content={data.roadmap} />}
    </div>
  );
}

function ScoreBox({ label, score, color }) {
  return (
    <div className="text-center p-3 rounded-xl bg-black/40 border border-white/5">
      <p className="font-accent text-2xl font-bold" style={{ color }}>{score || "-"}</p>
      <p className="text-xs text-zinc-500 mt-0.5">{label}</p>
    </div>
  );
}

function Section({ title, content }) {
  return (
    <div>
      <h4 className="text-xs uppercase tracking-wider text-zinc-500 mb-1">{title}</h4>
      <p className="text-sm text-zinc-300">{content}</p>
    </div>
  );
}
