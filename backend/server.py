from fastapi import FastAPI, APIRouter, HTTPException
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import httpx
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
from datetime import datetime, timezone
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

EMERGENT_LLM_KEY = os.environ.get('EMERGENT_LLM_KEY', '')

app = FastAPI()
api_router = APIRouter(prefix="/api")

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')

# ---------- Models ----------

class CodeEvalRequest(BaseModel):
    code: str
    language: str
    problem_statement: str = ""
    expected_behavior: str = ""

class CodeExecRequest(BaseModel):
    source_code: str
    language_id: int
    stdin: str = ""

class QuizSubmitRequest(BaseModel):
    topic: str
    answers: dict  # {question_index: selected_option}
    total_questions: int

class InterviewEvalRequest(BaseModel):
    question: str
    transcript: str
    filler_words: int = 0
    speech_speed: str = "normal"

class ProgressUpdate(BaseModel):
    action: str  # "quiz_complete", "interview_complete", "code_submit"
    xp_earned: int = 0
    details: dict = {}

# ---------- Helpers ----------

async def get_ai_response(system_msg: str, user_msg: str) -> str:
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=str(uuid.uuid4()),
            system_message=system_msg
        ).with_model("gemini", "gemini-2.5-flash")
        response = await chat.send_message(UserMessage(text=user_msg))
        return response
    except Exception as e:
        logger.error(f"AI Error: {e}")
        raise HTTPException(status_code=500, detail=f"AI service error: {str(e)}")

async def get_or_create_progress():
    progress = await db.progress.find_one({"user": "default"}, {"_id": 0})
    if not progress:
        progress = {
            "user": "default",
            "xp": 0,
            "level": 1,
            "streak": 0,
            "last_active": datetime.now(timezone.utc).isoformat(),
            "quizzes_taken": 0,
            "interviews_given": 0,
            "codes_submitted": 0,
            "total_score": 0,
            "badges": [],
        }
        await db.progress.insert_one({**progress})
    return progress

# ---------- Routes ----------

@api_router.get("/")
async def root():
    return {"message": "Elevate AI API"}

# --- Progress ---
@api_router.get("/progress")
async def get_progress():
    return await get_or_create_progress()

@api_router.post("/progress/update")
async def update_progress(req: ProgressUpdate):
    progress = await get_or_create_progress()
    xp = progress["xp"] + req.xp_earned
    level = 1 + xp // 500
    updates = {
        "xp": xp,
        "level": level,
        "last_active": datetime.now(timezone.utc).isoformat(),
    }
    if req.action == "quiz_complete":
        updates["quizzes_taken"] = progress["quizzes_taken"] + 1
    elif req.action == "interview_complete":
        updates["interviews_given"] = progress["interviews_given"] + 1
    elif req.action == "code_submit":
        updates["codes_submitted"] = progress["codes_submitted"] + 1

    # Streak logic
    from datetime import timedelta
    last = datetime.fromisoformat(progress["last_active"])
    now = datetime.now(timezone.utc)
    if (now - last).days <= 1:
        updates["streak"] = progress["streak"] + 1
    elif (now - last).days > 1:
        updates["streak"] = 1

    await db.progress.update_one({"user": "default"}, {"$set": updates})
    updated = await db.progress.find_one({"user": "default"}, {"_id": 0})
    return updated

# --- Code Evaluation ---
@api_router.post("/code/evaluate")
async def evaluate_code(req: CodeEvalRequest):
    system_msg = """You are Elevate AI — a coding evaluator for placement readiness.
Be direct, analytical. Avoid motivational fluff.
When given code, you must:
1. Analyze correctness
2. Evaluate time & space complexity
3. Identify edge cases
4. Suggest improvements
5. Give scores out of 10: Logic, Optimization, Code Quality
6. Provide a short improvement roadmap
Respond in structured JSON format:
{
  "correctness": "...",
  "time_complexity": "...",
  "space_complexity": "...",
  "edge_cases": ["..."],
  "improvements": ["..."],
  "scores": {"logic": X, "optimization": X, "code_quality": X},
  "roadmap": "..."
}"""
    user_msg = f"Problem: {req.problem_statement}\nExpected: {req.expected_behavior}\nLanguage: {req.language}\nCode:\n```\n{req.code}\n```"
    result = await get_ai_response(system_msg, user_msg)

    await db.code_submissions.insert_one({
        "id": str(uuid.uuid4()),
        "code": req.code,
        "language": req.language,
        "problem": req.problem_statement,
        "evaluation": result,
        "timestamp": datetime.now(timezone.utc).isoformat()
    })

    return {"evaluation": result}

# --- Code Execution (Judge0 proxy) ---
@api_router.post("/code/execute")
async def execute_code(req: CodeExecRequest):
    # Use Judge0 CE public instance
    judge0_url = "https://judge0-ce.p.rapidapi.com/submissions"
    headers = {
        "Content-Type": "application/json",
        "X-RapidAPI-Key": os.environ.get("JUDGE0_API_KEY", ""),
        "X-RapidAPI-Host": "judge0-ce.p.rapidapi.com"
    }
    payload = {
        "source_code": req.source_code,
        "language_id": req.language_id,
        "stdin": req.stdin
    }

    # If no Judge0 key, simulate with AI
    if not os.environ.get("JUDGE0_API_KEY"):
        system_msg = """You are a code execution simulator. Execute the given code mentally and return the output.
Respond ONLY in JSON: {"stdout": "...", "stderr": "", "status": {"description": "Accepted"}, "time": "0.01", "memory": 256}
If there's an error, put it in stderr and set status description to "Runtime Error" or "Compilation Error"."""
        user_msg = f"Language ID: {req.language_id}\nStdin: {req.stdin}\nCode:\n```\n{req.source_code}\n```"
        result = await get_ai_response(system_msg, user_msg)
        return {"result": result, "simulated": True}

    try:
        async with httpx.AsyncClient(timeout=30) as http:
            resp = await http.post(f"{judge0_url}?base64_encoded=false&wait=true", json=payload, headers=headers)
            return {"result": resp.json(), "simulated": False}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# --- Quiz ---
@api_router.get("/quiz/{topic}")
async def get_quiz(topic: str):
    system_msg = """You are an aptitude quiz generator for placement readiness.
Generate exactly 10 multiple choice questions on the given topic.
Respond in JSON array format:
[{"question": "...", "options": ["A", "B", "C", "D"], "correct": 0, "explanation": "..."}]
where correct is the 0-based index of the correct option.
Questions should be placement-level difficulty."""
    result = await get_ai_response(system_msg, f"Generate 10 MCQ questions on: {topic}")
    return {"topic": topic, "questions": result}

@api_router.post("/quiz/submit")
async def submit_quiz(req: QuizSubmitRequest):
    score = req.answers.get("score", 0)
    total = req.total_questions

    system_msg = """You are Elevate AI — an aptitude performance analyzer.
When given quiz results, you must:
1. Identify weak concepts
2. Suggest specific topics to revise
3. Recommend practice intensity (Low/Medium/High)
4. Provide a readiness score out of 100
5. Suggest next logical topic
Respond in JSON:
{"weak_concepts": [...], "topics_to_revise": [...], "practice_intensity": "...", "readiness_score": X, "next_topic": "..."}"""

    user_msg = f"Topic: {req.topic}\nScore: {score}/{total}\nWeak areas: User got {total - score} wrong"
    analysis = await get_ai_response(system_msg, user_msg)

    record = {
        "id": str(uuid.uuid4()),
        "topic": req.topic,
        "score": score,
        "total": total,
        "analysis": analysis,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    await db.quiz_attempts.insert_one({**record})

    return {"score": score, "total": total, "analysis": analysis}

# --- Interview Evaluation ---
@api_router.post("/interview/evaluate")
async def evaluate_interview(req: InterviewEvalRequest):
    system_msg = """You are Elevate AI — a communication & interview coach.
When given an interview response, you must:
1. Evaluate clarity, confidence, structure
2. Detect overused filler words
3. Suggest improvements
4. Give scores: Clarity (/10), Confidence (/10), Professionalism (/10)
5. Provide a refined improved sample answer
Respond in JSON:
{"clarity_score": X, "confidence_score": X, "professionalism_score": X, "feedback": "...", "filler_analysis": "...", "improvements": [...], "sample_answer": "..."}"""

    user_msg = f"Question: {req.question}\nTranscript: {req.transcript}\nFiller words detected: {req.filler_words}\nSpeech speed: {req.speech_speed}"
    result = await get_ai_response(system_msg, user_msg)

    record = {
        "id": str(uuid.uuid4()),
        "question": req.question,
        "transcript": req.transcript,
        "evaluation": result,
        "timestamp": datetime.now(timezone.utc).isoformat()
    }
    await db.interviews.insert_one({**record})

    return {"evaluation": result}

# --- Interview Questions ---
@api_router.get("/interview/questions")
async def get_interview_questions():
    system_msg = "You are an interview question generator. Generate 5 common placement interview questions. Respond as JSON array of strings."
    result = await get_ai_response(system_msg, "Generate 5 common placement interview questions covering HR, technical, and behavioral topics")
    return {"questions": result}

# --- History ---
@api_router.get("/history/quizzes")
async def get_quiz_history():
    records = await db.quiz_attempts.find({}, {"_id": 0}).sort("timestamp", -1).to_list(50)
    return records

@api_router.get("/history/interviews")
async def get_interview_history():
    records = await db.interviews.find({}, {"_id": 0}).sort("timestamp", -1).to_list(50)
    return records

@api_router.get("/history/code")
async def get_code_history():
    records = await db.code_submissions.find({}, {"_id": 0}).sort("timestamp", -1).to_list(50)
    return records

# --- Communication Tips ---
@api_router.post("/communication/tips")
async def get_communication_tips():
    system_msg = """You are a professional communication coach. Provide structured communication tips for interview success.
Respond in JSON:
{"tips": [{"title": "...", "description": "...", "practice": "..."}], "filler_words_to_avoid": [...], "body_language_tips": [...]}"""
    result = await get_ai_response(system_msg, "Give me 5 key communication tips for placement interviews")
    return {"tips": result}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
