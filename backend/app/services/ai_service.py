import asyncio
import json
import re
import time
from dataclasses import dataclass

import httpx

from app.core.config import get_settings

_SCORING_STOPWORDS = frozenset({
    "the", "and", "for", "are", "but", "not", "you", "all", "can", "had", "her", "was",
    "one", "our", "out", "day", "get", "has", "him", "his", "how", "its", "may", "new",
    "now", "old", "see", "two", "way", "who", "boy", "did", "she", "use", "her", "that",
    "this", "with", "from", "have", "been", "will", "would", "could", "should", "about",
    "what", "when", "where", "which", "their", "there", "these", "those", "than", "then",
    "them", "they", "your", "into", "also", "just", "like", "more", "some", "such", "only",
    "other", "after", "before", "being", "both", "each", "make", "made", "many", "much",
    "must", "need", "very", "well", "were", "while", "work", "years", "year",
    "các", "của", "cho", "và", "là", "có", "được", "trong", "với", "này", "đó", "khi",
    "như", "một", "các", "bạn", "tôi", "họ", "để", "từ", "theo", "trên", "dưới", "hay",
    "hoặc", "không", "nếu", "thì", "đã", "sẽ", "rất", "còn", "cũng", "vì", "nên",
})


@dataclass(frozen=True)
class CVInfo:
    skills: list[str]
    experience_summary: str
    education_summary: str


@dataclass(frozen=True)
class JDInfo:
    required_skills: list[str]
    responsibilities: list[str]


@dataclass(frozen=True)
class AssessmentQuestion:
    question: str
    type: str = "short_answer"


@dataclass(frozen=True)
class MatchResult:
    match_score: float
    extracted_skills: list[str]
    missing_skills: list[str]
    interview_questions: list[str]
    improvement_suggestions: list[str]
    summary: str


class AIService:
    def __init__(self) -> None:
        self.settings = get_settings()

    async def extract_cv_info(self, cv_text: str) -> CVInfo:
        try:
            if self._should_use_openai():
                data = await self._openai_json(
                    "Extract CV skills, experience summary, and education summary.",
                    cv_text,
                    ["skills", "experience_summary", "education_summary"],
                )
                return CVInfo(
                    skills=self._normalize_list(data.get("skills")),
                    experience_summary=str(data.get("experience_summary", "")),
                    education_summary=str(data.get("education_summary", "")),
                )

            if self._should_use_gemini():
                data = await self._gemini_json(
                    "Extract CV skills, experience summary, and education summary.",
                    cv_text,
                    ["skills", "experience_summary", "education_summary"],
                )
                return CVInfo(
                    skills=self._normalize_list(data.get("skills")),
                    experience_summary=str(data.get("experience_summary", "")),
                    education_summary=str(data.get("education_summary", "")),
                )
        except Exception:
            pass

        skills = self._extract_skills(cv_text)
        return CVInfo(
            skills=skills,
            experience_summary=self._summarize_section(cv_text, "experience"),
            education_summary=self._summarize_section(cv_text, "education"),
        )

    async def extract_jd_info(self, jd_text: str) -> JDInfo:
        try:
            if self._should_use_openai():
                data = await self._openai_json(
                    "Extract required skills and core responsibilities from this job description.",
                    jd_text,
                    ["required_skills", "responsibilities"],
                )
                return JDInfo(
                    required_skills=self._normalize_list(data.get("required_skills")),
                    responsibilities=self._normalize_list(data.get("responsibilities")),
                )

            if self._should_use_gemini():
                data = await self._gemini_json(
                    "Extract required skills and core responsibilities from this job description.",
                    jd_text,
                    ["required_skills", "responsibilities"],
                )
                return JDInfo(
                    required_skills=self._normalize_list(data.get("required_skills")),
                    responsibilities=self._normalize_list(data.get("responsibilities")),
                )
        except Exception:
            pass

        return JDInfo(
            required_skills=self._extract_skills(jd_text),
            responsibilities=self._extract_responsibilities(jd_text),
        )

    async def match_cv_with_jd(self, cv_text: str, jd_text: str) -> MatchResult:
        cv_info = await self.extract_cv_info(cv_text)
        jd_info = await self.extract_jd_info(jd_text)

        try:
            if self._should_use_openai():
                data = await self._openai_json(
                    "Analyze this CV against this job description. Return recruitment analysis JSON.",
                    f"CV:\n{cv_text}\n\nJOB DESCRIPTION:\n{jd_text}",
                    [
                        "match_score",
                        "extracted_skills",
                        "missing_skills",
                        "interview_questions",
                        "improvement_suggestions",
                        "summary",
                    ],
                )
                return self._match_result_from_data(data, cv_info, jd_info)

            if self._should_use_gemini():
                data = await self._gemini_json(
                    "Analyze this CV against this job description. Return recruitment analysis JSON.",
                    f"CV:\n{cv_text}\n\nJOB DESCRIPTION:\n{jd_text}",
                    [
                        "match_score",
                        "extracted_skills",
                        "missing_skills",
                        "interview_questions",
                        "improvement_suggestions",
                        "summary",
                    ],
                )
                return self._match_result_from_data(data, cv_info, jd_info)
        except Exception:
            pass

        return self._mock_match(cv_info, jd_info)

    def _mock_match(self, cv_info: CVInfo, jd_info: JDInfo) -> MatchResult:
        cv_skills = {skill.lower(): skill for skill in cv_info.skills}
        jd_skills = {skill.lower(): skill for skill in jd_info.required_skills}
        matched = sorted(set(cv_skills).intersection(jd_skills))
        missing = [jd_skills[key] for key in sorted(set(jd_skills) - set(cv_skills))]
        score = round((len(matched) / max(len(jd_skills), 1)) * 100, 2)

        questions = [
            f"How have you used {skill} in a production project?"
            for skill in [cv_skills[key] for key in matched[:4]]
        ]
        questions.extend(
            f"What is your plan to close the gap in {skill}?"
            for skill in missing[:3]
        )
        if not questions:
            questions = [
                "Walk us through your most relevant project for this role.",
                "Which technical decision from your recent work would you change now?",
                "How do you validate that your work meets business requirements?",
            ]

        suggestions = [
            f"Add measurable evidence for {skill} if you have used it."
            for skill in missing[:4]
        ]
        suggestions.extend(
            [
                "Move the most relevant projects closer to the top of the CV.",
                "Quantify impact with metrics, scale, or business outcomes.",
            ]
        )

        return MatchResult(
            match_score=score,
            extracted_skills=cv_info.skills,
            missing_skills=missing,
            interview_questions=questions,
            improvement_suggestions=suggestions,
            summary=(
                f"The candidate matches {score}% of detected role skills. "
                f"Strongest overlap: {', '.join([cv_skills[key] for key in matched[:5]]) or 'none detected'}."
            ),
        )

    def _match_result_from_data(
        self,
        data: dict,
        cv_info: CVInfo,
        jd_info: JDInfo,
    ) -> MatchResult:
        fallback = self._mock_match(cv_info, jd_info)
        return MatchResult(
            match_score=float(data.get("match_score") or fallback.match_score),
            extracted_skills=self._normalize_list(data.get("extracted_skills"))
            or fallback.extracted_skills,
            missing_skills=self._normalize_list(data.get("missing_skills"))
            or fallback.missing_skills,
            interview_questions=self._normalize_list(data.get("interview_questions"))
            or fallback.interview_questions,
            improvement_suggestions=self._normalize_list(
                data.get("improvement_suggestions")
            )
            or fallback.improvement_suggestions,
            summary=str(data.get("summary") or fallback.summary),
        )

    def _should_use_openai(self) -> bool:
        return self.settings.ai_provider.lower() == "openai" and bool(
            self.settings.openai_api_key
        )

    def _should_use_gemini(self) -> bool:
        return self._has_gemini() and self.settings.ai_provider.lower() == "gemini"

    def _has_gemini(self) -> bool:
        return bool(getattr(self.settings, "gemini_api_key", None))

    def _has_openai(self) -> bool:
        return bool(self.settings.openai_api_key)

    def _extract_json_object(self, text: str) -> dict:
        text = (text or "").strip()
        if not text:
            return {}
        try:
            return json.loads(text)
        except json.JSONDecodeError:
            pass
        fenced = re.search(r"```(?:json)?\s*([\s\S]*?)```", text)
        if fenced:
            try:
                return json.loads(fenced.group(1).strip())
            except json.JSONDecodeError:
                pass
        brace = re.search(r"\{[\s\S]*\}", text)
        if brace:
            try:
                return json.loads(brace.group(0))
            except json.JSONDecodeError:
                pass
        return {}

    def _tokenize_meaningful(self, text: str) -> set[str]:
        tokens = re.findall(r"[a-zA-Z0-9+#.]{2,}", (text or "").lower())
        return {t for t in tokens if t not in _SCORING_STOPWORDS and len(t) > 2}

    def _is_gibberish_answer(self, text: str) -> bool:
        """Phát hiện gõ bừa / ký tự ngẫu nhiên (không phải câu trả lời thật)."""
        t = (text or "").strip()
        if len(t) < 4:
            return False

        compact = re.sub(r"\s+", "", t)
        if len(compact) >= 4 and len(set(compact.lower())) <= 2:
            return True

        letters = [c for c in t.lower() if c.isalpha()]
        if len(letters) >= 6:
            vowels = sum(1 for c in letters if c in "aeiouyáàảãạăắằẳẵặâấầẩẫậéèẻẽẹêếềểễệíìỉĩịóòỏõọôốồổỗộơớờởỡợúùủũụưứừửữựýỳỷỹỵ")
            if vowels / len(letters) < 0.12:
                return True

        tokens = self._tokenize_meaningful(t)
        if len(t) >= 10 and len(tokens) == 0:
            return True

        if len(compact) >= 8 and len(tokens) <= 1 and len(set(compact)) / len(compact) > 0.7:
            return True

        if re.fullmatch(r"(.)\1{5,}", compact):
            return True

        return False

    def _with_scoring_meta(
        self,
        result: dict,
        method: str,
        label: str,
        duration_ms: int,
    ) -> dict:
        result["scoring_method"] = method
        result["scoring_label"] = label
        result["scoring_duration_ms"] = duration_ms
        return result

    async def _openai_json(self, instruction: str, content: str, keys: list[str]) -> dict:
        schema_hint = {key: "array or string or number" for key in keys}
        try:
            async with httpx.AsyncClient(timeout=45) as client:
                response = await client.post(
                    "https://api.groq.com/openai/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {self.settings.openai_api_key}",
                        "Content-Type": "application/json",
                    },
                    json={
                        "model": self.settings.openai_model,
                        "response_format": {"type": "json_object"},
                        "messages": [
                            {
                                "role": "system",
                                "content": (
                                    "You are a recruitment analysis engine. "
                                    f"Return valid JSON with these keys: {json.dumps(schema_hint)}."
                                ),
                            },
                            {"role": "user", "content": f"{instruction}\n\n{content}"},
                        ],
                    },
                )
                response.raise_for_status()
                result = response.json()
                return json.loads(result["choices"][0]["message"]["content"])
        except Exception as e:
            print(f"OpenAI/Groq API error: {e}")
            raise

    async def _gemini_json_sdk(self, instruction: str, content: str) -> dict:
        import google.generativeai as genai

        def _call() -> str:
            genai.configure(api_key=self.settings.gemini_api_key)
            model = genai.GenerativeModel(self.settings.gemini_model)
            prompt = f"{instruction}\n\n{content}".strip()
            response = model.generate_content(
                prompt,
                generation_config=genai.GenerationConfig(
                    response_mime_type="application/json",
                ),
            )
            return response.text or ""

        loop = asyncio.get_event_loop()
        text = await loop.run_in_executor(None, _call)
        return self._extract_json_object(text)

    async def _gemini_json(self, instruction: str, content: str, keys: list[str]) -> dict:
        schema_hint = {key: "array or string or number" for key in keys}
        prompt = (
            "You are a recruitment analysis engine. "
            f"Return only valid JSON with these keys: {json.dumps(schema_hint)}.\n"
            f"{instruction}\n\n{content}"
        )
        url = (
            "https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self.settings.gemini_model}:generateContent"
        )

        if self._has_gemini():
            try:
                return await self._gemini_json_sdk(instruction, content)
            except Exception as sdk_error:
                print(f"Gemini SDK error: {sdk_error}")

        try:
            async with httpx.AsyncClient(timeout=60) as client:
                response = await client.post(
                    url,
                    params={"key": self.settings.gemini_api_key},
                    json={
                        "contents": [{"parts": [{"text": prompt}]}],
                        "generationConfig": {"responseMimeType": "application/json"},
                    },
                )
                if not response.is_success:
                    print(f"Gemini HTTP {response.status_code}: {response.text[:400]}")
                    response.raise_for_status()
                payload = response.json()
                text = payload["candidates"][0]["content"]["parts"][0]["text"]
                return self._extract_json_object(text)
        except Exception as e:
            print(f"Gemini API error: {e}")
            raise

    def _extract_skills(self, text: str) -> list[str]:
        skill_catalog = [
            "Python", "FastAPI", "Django", "Flask", "React", "Vue", "Angular",
            "JavaScript", "TypeScript", "Node.js", "SQL", "MySQL", "PostgreSQL",
            "MongoDB", "Redis", "Docker", "Kubernetes", "AWS", "Azure", "GCP",
            "REST API", "GraphQL", "Machine Learning", "Deep Learning", "NLP",
            "LLM", "Git", "CI/CD", "TailwindCSS", "SQLAlchemy", "Pydantic",
            "Microservices", "System Design", "Agile", "Testing",
        ]
        normalized = text.lower()
        found = [
            skill for skill in skill_catalog
            if re.search(rf"(?<![a-z0-9]){re.escape(skill.lower())}(?![a-z0-9])", normalized)
        ]
        return sorted(dict.fromkeys(found))

    def _extract_responsibilities(self, text: str) -> list[str]:
        lines = [line.strip(" -\t") for line in text.splitlines() if line.strip()]
        candidates = [
            line for line in lines
            if len(line) > 25
            and any(keyword in line.lower() for keyword in ["develop", "build", "design", "manage", "lead", "implement"])
        ]
        return candidates[:8] or lines[:5]

    def _summarize_section(self, text: str, section_name: str) -> str:
        pattern = re.compile(rf"{section_name}[\s\S]{{0,700}}", re.IGNORECASE)
        match = pattern.search(text)
        summary = match.group(0) if match else text[:500]
        return " ".join(summary.split())[:700]

    async def evaluate_assessment_answers(
        self, 
        jd_text: str, 
        questions: list, 
        answers: list[str]
    ) -> float:
        """Evaluate assessment answers using AI and return a score (0-100)"""
        if not self._should_use_gemini():
            raise ValueError("Gemini API is required for answer evaluation")
        
        # Format questions and answers for evaluation
        qa_pairs = []
        for i, (q, a) in enumerate(zip(questions, answers)):
            question_text = q.get("quest  ion", str(q)) if isinstance(q, dict) else str(q)
            qa_pairs.append(f"Q{i+1}: {question_text}\nA{i+1}: {a}")
        
        qa_text = "\n\n".join(qa_pairs)
        
        evaluation_prompt = f"""
Evaluate these assessment answers based on the job description and questions.
Score the answers on a scale of 0-100 based on:
1. Technical accuracy and relevance (40%)
2. Depth and completeness of knowledge (35%)
3. Problem-solving approach (25%)

Job Description:
{jd_text}

Q&A:
{qa_text}

Return a JSON response with only a 'score' field containing an integer from 0 to 100.
"""
        
        try:
            data = await self._gemini_json(
                evaluation_prompt,
                "",
                ["score"],
            )
            score = float(data.get("score", 0))
            score = max(0, min(100, score))  # Ensure score is between 0-100
            print(f"AI Evaluation - Score: {score}")
            return score
        except Exception as e:
            print(f"Error evaluating answers with AI: {e}")
            raise

    def _normalize_list(self, value: object) -> list[str]:
        if isinstance(value, list):
            return [str(item).strip() for item in value if str(item).strip()]
        if isinstance(value, str):
            return [item.strip() for item in re.split(r"[,;\n]", value) if item.strip()]
        return []

    async def generate_assessment_questions(self, jd_text: str) -> list[AssessmentQuestion]:
        """Generate assessment questions based on job description"""
        questions = []
        
        # Thử gọi API thật để lấy cấu trúc JSON chứa phân loại câu hỏi động
        try:
            if self._should_use_openai():
                data = await self._openai_json(
                    "Generate 5 technical assessment questions for a job candidate based on this job description. Return a JSON with 'questions' array containing objects with 'question' and 'type' fields.",
                    jd_text,
                    ["questions"],
                )
                raw_qs = data.get("questions", [])
                for q in raw_qs:
                    if isinstance(q, dict):
                        q_text = q.get("question", "")
                        q_type = q.get("type", "short_answer")
                        if q_text:
                            questions.append(AssessmentQuestion(question=str(q_text), type=str(q_type)))
                    else:
                        if str(q).strip():
                            questions.append(AssessmentQuestion(question=str(q), type="short_answer"))

            elif self._should_use_gemini():
                data = await self._gemini_json(
                    "Generate 5 technical assessment questions for a job candidate based on this job description. Return a JSON with 'questions' array containing objects with 'question' and 'type' fields.",
                    jd_text,
                    ["questions"],
                )
                raw_qs = data.get("questions", [])
                for q in raw_qs:
                    if isinstance(q, dict):
                        q_text = q.get("question", "")
                        q_type = q.get("type", "short_answer")
                        if q_text:
                            questions.append(AssessmentQuestion(question=str(q_text), type=str(q_type)))
                    else:
                        if str(q).strip():
                            questions.append(AssessmentQuestion(question=str(q), type="short_answer"))
        except Exception as e:
            print(f"\n[AI CLOUD ERROR] Đã chủ động kích hoạt tầng phòng thủ cứu hộ Offline: {e}\n")
            pass

        # Tuyến cứu hộ Offline 100% khi kết nối mạng/API thất bại
        if len(questions) < 5:
            local_skills = self._extract_skills(jd_text)
            local_resps = self._extract_responsibilities(jd_text)
            
            # Generate more contextual questions based on JD content
            if local_skills:
                for skill in local_skills[:2]:
                    questions.append(AssessmentQuestion(
                        question=f"Describe your hands-on experience with {skill}. What projects have you built and what challenges did you overcome?",
                        type="short_answer"
                    ))
            
            if local_resps:
                for resp in local_resps[:2]:
                    resp_short = resp[:150] if len(resp) > 150 else resp
                    questions.append(AssessmentQuestion(
                        question=f"How would you tackle this responsibility: {resp_short}? Walk through your approach.",
                        type="short_answer"
                    ))
            
            # Add general but role-relevant questions
            if len(questions) < 4:
                questions.append(AssessmentQuestion(
                    question="Describe a challenging technical problem you solved recently and the technologies you used.",
                    type="short_answer"
                ))
            
            if len(questions) < 5:
                questions.append(AssessmentQuestion(
                    question="Why are you interested in this position and what specific value would you bring to the team?",
                    type="short_answer"
                ))
        
        return questions[:5]

    def _questions_from_cv_jd_offline(
        self, cv_text: str, jd_text: str, num_questions: int = 5
    ) -> list[AssessmentQuestion]:
        cv_skills = self._extract_skills(cv_text)
        jd_skills = self._extract_skills(jd_text)
        matched = [skill for skill in cv_skills if skill.lower() in {s.lower() for s in jd_skills}]
        missing = [skill for skill in jd_skills if skill.lower() not in {s.lower() for s in cv_skills}]

        questions: list[AssessmentQuestion] = []
        for skill in matched[:2]:
            questions.append(
                AssessmentQuestion(
                    question=f"Dựa trên CV của bạn, hãy mô tả kinh nghiệm thực tế với {skill} cho vị trí này.",
                    type="short_answer",
                )
            )
        for skill in missing[:2]:
            questions.append(
                AssessmentQuestion(
                    question=f"Bạn sẽ bù đắp kỹ năng {skill} (yêu cầu trong JD) như thế nào?",
                    type="short_answer",
                )
            )

        responsibilities = self._extract_responsibilities(jd_text)
        for resp in responsibilities[: max(0, num_questions - len(questions))]:
            resp_short = resp[:150] if len(resp) > 150 else resp
            questions.append(
                AssessmentQuestion(
                    question=f"Theo CV và JD, bạn sẽ đảm nhận trách nhiệm này như thế nào: {resp_short}?",
                    type="short_answer",
                )
            )

        while len(questions) < num_questions:
            questions.append(
                AssessmentQuestion(
                    question="Hãy nêu dự án hoặc kinh nghiệm trong CV phù hợp nhất với vị trí này.",
                    type="short_answer",
                )
            )

        return questions[:num_questions]

    def _parse_generated_questions(
        self, questions_raw: object, num_questions: int
    ) -> list[AssessmentQuestion]:
        if not isinstance(questions_raw, list):
            questions_raw = [questions_raw]

        questions: list[AssessmentQuestion] = []
        for q in questions_raw:
            if isinstance(q, str) and q.strip():
                questions.append(AssessmentQuestion(question=q.strip(), type="short_answer"))
            elif isinstance(q, dict):
                q_text = str(q.get("question", "")).strip()
                if q_text:
                    questions.append(
                        AssessmentQuestion(
                            question=q_text,
                            type=str(q.get("type", "short_answer")),
                        )
                    )
            if len(questions) >= num_questions:
                break
        return questions

    async def generate_questions_from_cv(self, cv_text: str, jd_text: str, num_questions: int = 5) -> list[AssessmentQuestion]:
        """
        Generate assessment questions based on candidate's CV and job description
        Uses AI to create personalized questions that test relevant skills and experience
        """
        if not self._should_use_gemini() and not self._should_use_openai():
            return self._questions_from_cv_jd_offline(cv_text, jd_text, num_questions)

        prompt = f"""
Based on the candidate's CV and job description, generate {num_questions} personalized assessment questions 
that test the candidate's relevant skills, experience, and fit for the role.

Candidate CV:
{cv_text}

Job Description:
{jd_text}

Return a JSON object with a "questions" field containing an array of {num_questions} items.
Each item may be a string or an object with "question" and optional "type" fields.
"""

        try:
            if self._should_use_gemini():
                data = await self._gemini_json(prompt, "", ["questions"])
            else:
                data = await self._openai_json(prompt, "", ["questions"])

            questions = self._parse_generated_questions(data.get("questions", []), num_questions)
            if questions:
                print(f"Generated {len(questions)} personalized questions from CV and JD")
                return questions
        except Exception as e:
            print(f"Error generating questions from CV: {e}")

        print("Falling back to offline CV/JD question generation")
        return self._questions_from_cv_jd_offline(cv_text, jd_text, num_questions)

    def _parse_score_payload(self, data: dict) -> dict | None:
        if not data:
            return None

        score_raw = data.get("score")
        if score_raw is None and isinstance(data.get("evaluation"), dict):
            score_raw = data["evaluation"].get("score")
        if score_raw is None and isinstance(data.get("result"), dict):
            score_raw = data["result"].get("score")

        if score_raw is None:
            return None

        try:
            score = float(score_raw)
        except (TypeError, ValueError):
            return None

        feedback = data.get("feedback") or data.get("comment") or ""
        if not feedback and isinstance(data.get("evaluation"), dict):
            feedback = data["evaluation"].get("feedback", "")

        strengths = data.get("strengths") or data.get("strength") or []
        improvements = data.get("improvements") or data.get("improvement") or []

        return {
            "score": max(0.0, min(100.0, score)),
            "feedback": str(feedback),
            "strengths": self._normalize_list(strengths),
            "improvements": self._normalize_list(improvements),
        }

    def _build_scoring_prompt(self, jd_text: str, questions: list, answers: list[str]) -> str:
        qa_blocks = []
        for i, (q, a) in enumerate(zip(questions, answers), 1):
            q_text = q.get("question", "") if isinstance(q, dict) else str(q)
            qa_blocks.append(
                f"--- Câu {i} ---\n"
                f"CÂU HỎI: {q_text}\n"
                f"CÂU TRẢ LỜI: {(a or '').strip() or '(không trả lời)'}"
            )

        return f"""
Bạn là chuyên gia phỏng vấn kỹ thuật. Chấm điểm ứng viên dựa trên MỨC ĐỘ PHÙ HỢP giữa từng câu trả lời với câu hỏi tương ứng và mô tả công việc.

QUY TẮC BẮT BUỘC:
- KHÔNG chấm theo độ dài ký tự hay số từ.
- Câu trả lời ngắn nhưng đúng, đủ ý, bám câu hỏi → điểm cao.
- Câu trả lời dài nhưng lạc đề, không liên quan câu hỏi → điểm thấp.
- Đánh giá: độ đúng kỹ thuật, mức bám câu hỏi, chiều sâu, ví dụ thực tế, phù hợp JD.

MÔ TẢ CÔNG VIỆC:
{jd_text[:4000]}

BẢNG CÂU HỎI - CÂU TRẢ LỜI:
{chr(10).join(qa_blocks)}

Trả về JSON (tiếng Việt):
{{
  "score": <số nguyên 0-100, điểm tổng>,
  "feedback": "<nhận xét ngắn về mức phù hợp tổng thể>",
  "strengths": ["<điểm mạnh 1>", "<điểm mạnh 2>"],
  "improvements": ["<cần cải thiện 1>", "<cần cải thiện 2>"]
}}
""".strip()

    def _format_ai_failure_hint(self, error: str) -> str:
        lowered = error.lower()
        if "429" in error or "quota" in lowered:
            return (
                f"Lỗi API: hết quota hoặc model không còn free tier "
                f"({self.settings.gemini_model if self._has_gemini() else self.settings.openai_model}). "
                "Thử đổi GEMINI_MODEL=gemini-2.5-flash trong backend/.env và khởi động lại server."
            )
        if "401" in error or "403" in error or "api key" in lowered:
            return "Lỗi API: API key không hợp lệ. Kiểm tra GEMINI_API_KEY trong backend/.env."
        if "404" in error and "model" in lowered:
            return (
                f"Lỗi API: model '{self.settings.gemini_model}' không tồn tại. "
                "Đổi GEMINI_MODEL (ví dụ gemini-2.5-flash) và khởi động lại server."
            )
        return f"Lỗi API: {error[:200]}"

    def _scoring_provider_order(self) -> list[str]:
        preferred = self.settings.ai_provider.lower()
        order: list[str] = []
        if preferred == "gemini" and self._has_gemini():
            order.append("gemini")
        if preferred == "openai" and self._has_openai():
            order.append("openai")
        if self._has_gemini() and "gemini" not in order:
            order.append("gemini")
        if self._has_openai() and "openai" not in order:
            order.append("openai")
        return order

    def _relevance_score_assessment(
        self, jd_text: str, questions: list, answers: list[str]
    ) -> dict:
        """Chấm theo mức bám câu hỏi + JD (không dùng độ dài ký tự)."""
        jd_skills = {s.lower() for s in self._extract_skills(jd_text)}
        per_question: list[float] = []
        weak_questions: list[str] = []

        question_count = max(len(questions), len(answers), 1)
        for idx in range(question_count):
            q = questions[idx] if idx < len(questions) else {}
            a = answers[idx] if idx < len(answers) else ""
            q_text = q.get("question", "") if isinstance(q, dict) else str(q)
            a_text = (a or "").strip()

            if not a_text:
                per_question.append(0.0)
                weak_questions.append(f"Câu {idx + 1}: chưa trả lời")
                continue

            if self._is_gibberish_answer(a_text):
                per_question.append(0.0)
                weak_questions.append(f"Câu {idx + 1}: nội dung không hợp lệ (gõ bừa/ký tự ngẫu nhiên)")
                continue

            q_tokens = self._tokenize_meaningful(q_text)
            a_tokens = self._tokenize_meaningful(a_text)
            overlap = (len(q_tokens & a_tokens) / len(q_tokens)) if q_tokens else 0.0

            skill_hits = 0.0
            if jd_skills:
                answer_lower = a_text.lower()
                skill_hits = sum(1 for skill in jd_skills if skill in answer_lower) / len(jd_skills)

            if overlap < 0.12 and skill_hits < 0.08:
                per_question.append(5.0)
                weak_questions.append(f"Câu {idx + 1}: trả lời chưa bám câu hỏi/JD")
                continue

            question_score = (overlap * 0.6 + skill_hits * 0.4) * 100
            per_question.append(max(0.0, min(95.0, question_score)))

        avg_score = sum(per_question) / len(per_question) if per_question else 0.0
        strengths: list[str] = []
        improvements: list[str] = list(weak_questions[:3])

        if avg_score >= 70:
            strengths = ["Câu trả lời bám sát nội dung câu hỏi", "Thể hiện kiến thức phù hợp JD"]
        elif avg_score >= 45:
            strengths = ["Một số câu trả lời có nội dung liên quan"]
            improvements = improvements or ["Cần trả lời cụ thể và bám sát hơn từng câu hỏi"]
        else:
            improvements = improvements or ["Cần trả lời đúng trọng tâm câu hỏi và yêu cầu công việc"]

        return self._with_scoring_meta(
            {
                "score": round(avg_score, 2),
                "feedback": (
                    "Chế độ dự phòng: so khớp từ khóa câu hỏi/JD (AI API không khả dụng). "
                    "Không chấm theo độ dài ký tự."
                ),
                "strengths": strengths,
                "improvements": improvements,
            },
            method="relevance_fallback",
            label="Chấm tự động (dự phòng — không phải AI)",
            duration_ms=0,
        )

    async def score_assessment(
        self,
        jd_text: str,
        questions: list,
        answers: list[str],
    ) -> dict:
        started = time.perf_counter()
        non_empty_answers = [a.strip() for a in answers if a and a.strip()]
        if not non_empty_answers:
            elapsed = int((time.perf_counter() - started) * 1000)
            return self._with_scoring_meta(
                {
                    "score": 0.0,
                    "feedback": "Không có câu trả lời để chấm điểm.",
                    "strengths": [],
                    "improvements": ["Vui lòng trả lời đầy đủ các câu hỏi."],
                },
                method="no_answers",
                label="Không chấm — thiếu câu trả lời",
                duration_ms=elapsed,
            )

        evaluation_prompt = self._build_scoring_prompt(jd_text, questions, answers)
        keys = ["score", "feedback", "strengths", "improvements"]

        last_ai_error: str | None = None
        for provider in self._scoring_provider_order():
            try:
                if provider == "gemini":
                    data = await self._gemini_json(evaluation_prompt, "", keys)
                else:
                    data = await self._openai_json(evaluation_prompt, "", keys)

                parsed = self._parse_score_payload(data)
                if parsed is not None:
                    elapsed = int((time.perf_counter() - started) * 1000)
                    parsed["feedback"] = (
                        parsed.get("feedback")
                        or "Đã chấm bằng AI theo mức phù hợp câu hỏi và câu trả lời."
                    )
                    method = f"ai_{provider}"
                    label = f"Chấm bằng AI ({provider.upper()}) — {elapsed}ms"
                    print(f"[AI SCORING] provider={provider} score={parsed['score']} duration_ms={elapsed}")
                    return self._with_scoring_meta(parsed, method, label, elapsed)

                print(f"[AI SCORING] provider={provider} returned invalid JSON: {data}")
            except Exception as e:
                last_ai_error = str(e)
                print(f"[AI SCORING ERROR] provider={provider}: {e}")

        elapsed = int((time.perf_counter() - started) * 1000)
        print(f"[AI SCORING] AI unavailable after {elapsed}ms — relevance fallback")
        fallback = self._relevance_score_assessment(jd_text, questions, answers)
        fallback["scoring_duration_ms"] = elapsed
        if last_ai_error:
            hint = self._format_ai_failure_hint(last_ai_error)
            fallback["feedback"] = f"{fallback['feedback']} {hint}".strip()
        return fallback


ai_service = AIService()