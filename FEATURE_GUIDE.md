# 🎯 Candidate Application & AI Assessment Feature

## Complete User Flow

### For Candidates (Ứng viên)

#### Step 1: Upload CV
- Navigate to **"Hồ sơ của tôi"** (My CV)
- Upload PDF/DOCX file or paste text
- System extracts skills using AI

#### Step 2: Browse & Apply for Jobs
- Go to **"Tìm kiếm việc làm"** (Browse Jobs)
- Click **"Xem chi tiết & Ứng tuyển"** (View Details & Apply)
- Add optional cover letter
- Click **"Ứng tuyển ngay"** (Apply Now)

#### Step 3: Take AI Assessment
- After applying, assessment form opens
- Answer 5 technical questions based on job description
- Questions are AI-generated from job requirements
- Click **"Nộp bài đánh giá"** (Submit Assessment)

#### Step 4: View Results
- See immediate score (0-100%)
- Visual feedback (🎉 Xuất sắc / 👍 Làm tốt / 💪 Cần cố gắng)
- Encouragement message
- Form auto-closes after 3 seconds

#### Step 5: Track Applications
- Return to **"Tìm kiếm việc làm"**
- See application status with assessment score
- Can view detailed results anytime

---

### For Recruiters (Nhà tuyển dụng)

#### Tab 1: Ứng viên (Candidates)
- Global candidate ranking by CV match score
- Sorted highest to lowest

#### Tab 2: Tin tuyển dụng (Job Postings)
- Create, edit, activate/deactivate job postings
- View all applications per job
- See assessment status for each candidate
- View candidate answers in detail modal

**Applications Table Shows:**
- Candidate name
- Application date
- Assessment status (Completed/Pending)
- Score (as progress bar + percentage)
- Application status (Pending/Accepted/Rejected)
- Cover letter preview
- "View Assessment" button for details

#### Tab 3: Bảng xếp hạng (Assessment Leaderboard)
- **Select a job** → See candidates ranked by score
- Visual ranking with medals:
  - 🥇 1st place (gold background)
  - 🥈 2nd place (silver background)  
  - 🥉 3rd place (bronze background)
- Shows for each candidate:
  - Ranking position
  - Name
  - Score with progress bar
  - Quality badge (Xuất sắc/Tốt/Cần cải thiện)
  - Completion date
  - "Chi tiết" (Details) button

---

## 🤖 AI Scoring System

### Scoring Method
1. **Primary**: OpenAI/Groq API (if configured)
   - Evaluates answers against job requirements
   - Returns structured score with feedback
   
2. **Fallback**: Google Gemini API
   - Similar evaluation with fallback format
   
3. **Local**: Regex-based fallback (100% offline)
   - Scores based on answer length and keywords
   - Provides generic feedback

### Score Interpretation
- **90-100**: Excellent depth and accuracy, strong expertise
- **70-89**: Good understanding, mostly accurate with minor gaps
- **50-69**: Adequate knowledge, some gaps
- **30-49**: Basic understanding, significant gaps
- **0-29**: Insufficient or irrelevant answers

### AI Evaluation Criteria
- Technical accuracy
- Relevance to job requirements
- Depth and detail
- Practical experience demonstrated
- Communication clarity

---

## 📊 Database Schema

### Key Models
- **Assessment**: Stores questions, answers, score, completion status
- **Application**: Links candidate to job posting
- **User**: Candidate/Recruiter/Admin with applications & assessments
- **JobDescription**: Job posting with required skills

### Score Storage
- `Assessment.score`: Float (0-100)
- `Assessment.is_completed`: Boolean
- `Assessment.completed_at`: Timestamp

---

## 🔧 Technical Stack

### Backend
- **Framework**: FastAPI (Python)
- **Database**: SQLAlchemy ORM with SQLite
- **AI Integration**: OpenAI/Groq API, Google Gemini
- **Async**: Full async/await for API calls

### Frontend
- **Framework**: React with Vite
- **State**: useState hooks
- **UI**: TailwindCSS with custom components
- **Icons**: Lucide React

---

## ✨ Key Features

✅ **CV Upload & Extraction**
- PDF/DOCX file upload with text extraction
- Skill identification and summary generation

✅ **AI-Powered Question Generation**
- 5 unique questions based on job description
- Short-answer format for detailed responses

✅ **Real-Time AI Scoring**
- Evaluates answers against job requirements
- Immediate feedback to candidates

✅ **Candidate Leaderboard**
- Ranked by score (highest to lowest)
- Visual ranking badges
- Sorted assessment display

✅ **Assessment Details Modal**
- View Q&A pairs for each candidate
- Show original questions and their answers

✅ **Application Tracking**
- Candidates see all applications with scores
- Recruiters see all submissions per job

---

## 🚀 Next Steps / Enhancements

Potential improvements:
1. **Detailed Feedback**: Show AI feedback with strengths/improvements per answer
2. **Analytics Dashboard**: Trend analysis of assessment scores over time
3. **Export Results**: Export assessments as PDF for offline review
4. **Multiple Attempts**: Allow candidates to retake assessments
5. **Time Limit**: Add assessment time limits to encourage quick thinking
6. **Answer Quality Score**: Break down scoring by individual questions
7. **Notifications**: Email candidates with results
8. **Comparison**: Compare candidate against job requirements side-by-side

---

## 📝 Assessment Questions Example

**Job**: "Senior React Developer"

**Generated Questions:**
1. Describe your experience with React hooks and provide a specific example of a custom hook you created.
2. How would you optimize a React component with excessive re-renders? Explain your approach.
3. What strategies do you use to manage state in large React applications?
4. How do you approach testing React components? What tools do you prefer?
5. Why are you interested in this position and what value would you bring?

---

## 🔐 Permission & Access Control

| Role | Can Do |
|------|--------|
| **Candidate** | Upload CV, Browse jobs, Apply, Take assessment, View own results |
| **Recruiter** | Create/Edit jobs, View applications, See assessment scores, View Q&A |
| **Admin** | All recruiter permissions + user management |

---

## 📱 Responsive Design

All interfaces are fully responsive:
- ✅ Mobile-friendly job browser
- ✅ Touch-friendly assessment form
- ✅ Responsive tables with horizontal scroll
- ✅ Adaptive modals and forms
