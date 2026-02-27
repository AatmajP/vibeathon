import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Code2, Brain, Mic, Zap, Trophy, Flame, Target, TrendingUp, ChevronRight } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import axios from "axios";

const API = `${process.env.REACT_APP_BACKEND_URL}/api`;

const sections = [
  {
    id: "coding",
    title: "Coding Arena",
    description: "Write, compile, and get AI-powered feedback on your code. Practice DSA problems with real-time evaluation.",
    icon: Code2,
    color: "#00F0FF",
    path: "/coding",
    stats: "codes_submitted",
    gradient: "from-cyan-500/20 to-cyan-500/5",
  },
  {
    id: "aptitude",
    title: "Aptitude Gym",
    description: "Learn from curated video lessons and test yourself with AI-generated quizzes. Track weak areas and improve.",
    icon: Brain,
    color: "#7000FF",
    path: "/aptitude",
    stats: "quizzes_taken",
    gradient: "from-purple-500/20 to-purple-500/5",
  },
  {
    id: "communication",
    title: "Comm Studio",
    description: "Practice professional communication with speech analysis. Take AI mock interviews and get scored.",
    icon: Mic,
    color: "#00FF94",
    path: "/communication",
    stats: "interviews_given",
    gradient: "from-emerald-500/20 to-emerald-500/5",
  },
];

export default function Dashboard() {
  const [progress, setProgress] = useState({ xp: 0, level: 1, streak: 0, quizzes_taken: 0, interviews_given: 0, codes_submitted: 0 });

  useEffect(() => {
    axios.get(`${API}/progress`).then(r => setProgress(r.data)).catch(() => {});
  }, []);

  const xpInLevel = progress.xp % 500;
  const xpPercent = (xpInLevel / 500) * 100;

  return (
    <div data-testid="dashboard-page" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      {/* Hero Section */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mb-10" style={{ animationDelay: '0.1s' }}>
        {/* Welcome Card */}
        <div
          data-testid="welcome-card"
          className="col-span-full md:col-span-8 glass-card p-8 relative overflow-hidden animate-slide-up"
        >
          <div className="absolute top-0 right-0 w-64 h-64 bg-gradient-to-bl from-[#00F0FF]/10 to-transparent rounded-full blur-3xl -mr-20 -mt-20" />
          <div className="relative z-10">
            <span className="text-xs font-accent font-semibold text-[#00F0FF] tracking-widest uppercase">Placement Ready</span>
            <h1 className="text-4xl sm:text-5xl font-extrabold mt-2 mb-3 tracking-tight">
              Level Up Your <br />
              <span className="bg-gradient-to-r from-[#00F0FF] to-[#7000FF] bg-clip-text text-transparent">Career Skills</span>
            </h1>
            <p className="text-zinc-400 text-base max-w-lg">
              Code. Think. Speak. Three pillars of placement success. Track your progress, earn XP, and become interview-ready.
            </p>
            <div className="flex gap-3 mt-6">
              <Link
                to="/coding"
                data-testid="start-coding-btn"
                className="px-6 py-2.5 bg-[#00F0FF] text-black font-bold text-sm uppercase tracking-widest rounded-lg hover:shadow-[0_0_20px_rgba(0,240,255,0.4)] transition-all duration-300"
              >
                Start Coding
              </Link>
              <Link
                to="/aptitude"
                data-testid="take-quiz-btn"
                className="px-6 py-2.5 border border-white/20 text-white font-medium text-sm rounded-lg hover:bg-white/5 transition-all"
              >
                Take a Quiz
              </Link>
            </div>
          </div>
        </div>

        {/* Stats Card */}
        <div
          data-testid="stats-card"
          className="col-span-full md:col-span-4 glass-card p-6 flex flex-col justify-between animate-slide-up"
          style={{ animationDelay: '0.2s' }}
        >
          <div>
            <h3 className="text-sm font-semibold text-zinc-500 uppercase tracking-wider mb-4">Your Stats</h3>
            <div className="flex items-center gap-4 mb-5">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#00F0FF]/20 to-[#7000FF]/20 flex items-center justify-center border border-white/10">
                <span className="font-accent text-2xl font-bold text-[#00F0FF]">{progress.level}</span>
              </div>
              <div>
                <p className="text-xs text-zinc-500">LEVEL</p>
                <p className="font-accent text-lg font-semibold">{progress.xp} XP</p>
                <div className="w-24 h-1.5 bg-zinc-800 rounded-full mt-1">
                  <div className="xp-bar h-full" style={{ width: `${xpPercent}%` }} />
                </div>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <StatMini icon={Flame} value={progress.streak} label="Streak" color="text-orange-400" />
            <StatMini icon={Target} value={progress.quizzes_taken} label="Quizzes" color="text-[#7000FF]" />
            <StatMini icon={TrendingUp} value={progress.interviews_given} label="Interviews" color="text-[#00FF94]" />
          </div>
        </div>
      </div>

      {/* Section Cards */}
      <h2 className="text-lg font-semibold text-zinc-400 mb-4 uppercase tracking-wider" style={{ fontFamily: 'Outfit' }}>
        Training Modules
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {sections.map((section, i) => (
          <Link
            key={section.id}
            to={section.path}
            data-testid={`section-${section.id}`}
            className="section-card glass-card p-6 group animate-slide-up"
            style={{ animationDelay: `${0.3 + i * 0.1}s` }}
          >
            <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${section.gradient} flex items-center justify-center mb-4 border border-white/10 group-hover:scale-110 transition-transform`}>
              <section.icon className="w-6 h-6" style={{ color: section.color }} />
            </div>
            <h3 className="text-xl font-bold mb-2" style={{ fontFamily: 'Outfit' }}>{section.title}</h3>
            <p className="text-sm text-zinc-400 mb-4 leading-relaxed">{section.description}</p>
            <div className="flex items-center justify-between">
              <span className="font-accent text-sm font-semibold" style={{ color: section.color }}>
                {progress[section.stats] || 0} completed
              </span>
              <ChevronRight className="w-5 h-5 text-zinc-600 group-hover:text-white group-hover:translate-x-1 transition-all" />
            </div>
          </Link>
        ))}
      </div>

      {/* Quick Progress */}
      <div className="mt-10 glass-card p-6 animate-slide-up" style={{ animationDelay: '0.6s' }}>
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold" style={{ fontFamily: 'Outfit' }}>Overall Readiness</h3>
          <span className="font-accent text-sm text-[#00F0FF]">
            {Math.min(100, Math.round(((progress.quizzes_taken * 10 + progress.interviews_given * 15 + progress.codes_submitted * 10) / 3)))}%
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <ReadinessBar label="Coding" value={Math.min(100, progress.codes_submitted * 15)} color="#00F0FF" />
          <ReadinessBar label="Aptitude" value={Math.min(100, progress.quizzes_taken * 12)} color="#7000FF" />
          <ReadinessBar label="Communication" value={Math.min(100, progress.interviews_given * 20)} color="#00FF94" />
        </div>
      </div>
    </div>
  );
}

function StatMini({ icon: Icon, value, label, color }) {
  return (
    <div className="text-center">
      <Icon className={`w-4 h-4 mx-auto mb-1 ${color}`} />
      <p className="font-accent text-lg font-bold">{value}</p>
      <p className="text-xs text-zinc-500">{label}</p>
    </div>
  );
}

function ReadinessBar({ label, value, color }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1.5">
        <span className="text-zinc-400">{label}</span>
        <span className="font-accent font-semibold" style={{ color }}>{value}%</span>
      </div>
      <div className="w-full h-2 bg-zinc-800 rounded-full">
        <div className="h-full rounded-full transition-all duration-700" style={{ width: `${value}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}
