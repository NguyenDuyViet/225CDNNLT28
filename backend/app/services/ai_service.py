import json
import re
from dataclasses import dataclass

import httpx

from app.core.config import get_settings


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
        return self.settings.ai_provider.lower() == "gemini" and bool(
            self.settings.gemini_api_key
        )

    async def _openai_json(self, instruction: str, content: str, keys: list[str]) -> dict:
        schema_hint = {key: "array or string or number" for key in keys}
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

    async def _gemini_json(self, instruction: str, content: str, keys: list[str]) -> dict:
        schema_hint = {key: "array or string or number" for key in keys}
        url = (
            "https://generativelanguage.googleapis.com/v1/models/"
            f"{self.settings.gemini_model}:generateContent"
        )
        async with httpx.AsyncClient(timeout=45) as client:
            response = await client.post(
                url,
                params={"key": self.settings.gemini_api_key},
                json={
                    "contents": [
                        {
                            "parts": [
                                {
                                    "text": (
                                        "You are a recruitment analysis engine. "
                                        f"Return only valid JSON with these keys: {json.dumps(schema_hint)}.\n"
                                        f"{instruction}\n\n{content}"
                                    )
                                }
                            ]
                        }
                    ],
                    "generationConfig": {"response_mime_type": "application/json"},
                },
            )
            response.raise_for_status()
            text = response.json()["candidates"][0]["content"]["parts"][0]["text"]
            return json.loads(text)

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
            
            for skill in local_skills[:2]:
                questions.append(AssessmentQuestion(question=f"Describe your experience with {skill} and provide a specific example.", type="short_answer"))
            
            for resp in local_resps[:2]:
                questions.append(AssessmentQuestion(question=f"How would you approach: {resp[:100]}?", type="short_answer"))
            
            questions.append(AssessmentQuestion(question="Why are you interested in this position and what value would you bring?", type="short_answer"))
        
        return questions[:5]


ai_service = AIService()