# 🧪 Testing Guide: Candidate Application & AI Assessment

## End-to-End Testing Scenarios

### Scenario 1: Complete Candidate Application Flow

#### Prerequisites
- Recruiter account created
- Candidate account created
- Job posting created and published

#### Steps

**1. Candidate Uploads CV**
- Navigate to "Hồ sơ của tôi"
- Click "Chọn file" and upload a PDF/DOCX resume
- Or paste text directly
- Verify: Skills extracted, experience summary shown
- Expected: CV saved with extracted metadata

**2. Candidate Browses Jobs**
- Navigate to "Tìm kiếm việc làm"
- See job title, required skills, responsibilities
- Click "Xem chi tiết & Ứng tuyển"
- Verify: Full job description expanded
- Expected: Job details display correctly

**3. Candidate Applies for Job**
- Click "Ứng tuyển ngay"
- Optionally add cover letter
- Click "Ứng tuyển ngay" button again
- Verify: Application created
- Expected: Application appears in database

**4. Assessment Starts Automatically**
- Assessment form modal opens
- Verify: 5 questions displayed
- Questions should be about job skills/responsibilities
- Expected: Questions are relevant to job posting

**5. Candidate Answers Questions**
- Fill in all 5 text areas with detailed answers
- Each answer should be 50+ characters
- Example answers:
  - Q1: "I have 3+ years of React experience..."
  - Q2: "I use hooks and context API..."
  - Q3: "I always write unit tests..."
  - Q4: "I handle state with Redux..."
  - Q5: "This aligns with my career goals..."
- Expected: All answers recorded

**6. Submit Assessment**
- Click "Nộp bài đánh giá"
- Verify: Loading indicator appears
- Expected: Takes 5-15 seconds (depending on API)

**7. View Results**
- Score displays (e.g., 78.5%)
- Progress bar fills to the score percentage
- Visual feedback: 🎉 Xuất sắc / 👍 Làm tốt / 💪 Cần cố gắng
- Message: "Bài đánh giá của bạn đã được nộp thành công..."
- Expected: Auto-closes after 3 seconds

**8. Verify Application Status**
- Navigate back to "Tìm kiếm việc làm"
- See job card with blue border (applied)
- Shows "✓ Bài đánh giá hoàn tất (Điểm: 78%)"
- Expected: Status correctly displayed

---

### Scenario 2: Recruiter Reviews Submissions

#### Prerequisites
- At least 2 candidates have submitted assessments for the same job

#### Steps

**1. Access Recruiter Dashboard**
- Log in as Recruiter
- Navigate to Recruiter Dashboard
- Verify: Show "Xếp hạng ứng viên" / "Quản lý công việc" / "Bảng xếp hạng"

**2. View Applications Tab**
- Click "Tin tuyển dụng" tab
- See list of job postings
- Click "Xem đơn ứng tuyển" for a job
- Verify: Table shows all applications

**3. Inspect Application Details**
- See candidate name, application date
- View assessment status (Completed/Pending)
- Check score with progress bar
- Click "Xem bài test"
- Expected: Modal opens showing Q&A

**4. Review Assessment Modal**
- See candidate name at top
- Questions numbered 1-5
- Each question shows exact text
- Below each: "Trả lời: [candidate's answer]"
- Close button works
- Expected: All Q&A properly formatted

**5. View Leaderboard**
- Click "Bảng xếp hạng" tab
- Select a job
- See leaderboard table appear
- Verify: Multiple candidates displayed
- Expected: Sorted by score (highest first)

**6. Verify Ranking Display**
- 1st place: 🥇 medal badge + gold background
- 2nd place: 🥈 medal badge + silver background
- 3rd place: 🥉 medal badge + bronze background
- Rest: Number badge in gray
- Expected: Visual ranking clear

**7. Check Score Indicators**
- 75-100: 🌟 Xuất sắc (Excellent) - green badge
- 50-74: 👍 Tốt (Good) - yellow badge
- 0-49: 💪 Cần cải thiện (Needs improvement) - red badge
- Expected: Badges match score ranges

**8. View Candidate Details**
- Click "Chi tiết" button for a candidate
- Same modal appears as in Scenario 2-4
- Expected: Quick view of specific answers

---

### Scenario 3: Testing Edge Cases

#### Test 3.1: Short Answers
**Action**: Submit assessment with answers < 20 characters each
**Expected**: Score should be lower (basic understanding level)
**Verify**: Feedback says "Provide more detail"

#### Test 3.2: Long Answers
**Action**: Submit assessment with 500+ character answers
**Expected**: Score should be higher (if relevant)
**Verify**: No character limit exceeded

#### Test 3.3: Empty Answers
**Action**: Try to submit with empty text areas
**Expected**: Form should block submission (required field)
**Verify**: Error message or disabled button

#### Test 3.4: Duplicate Assessment
**Action**: Try to start assessment twice for same job
**Expected**: Existing assessment reused (not created twice)
**Verify**: Same assessment ID returned

#### Test 3.5: API Failure Handling
**Action**: Disconnect network before submitting
**Expected**: Error message shown
**Verify**: "Không thể nộp bài đánh giá" error

#### Test 3.6: Multiple Candidates Same Job
**Action**: Have 5 candidates submit for same job
**Expected**: Leaderboard shows all 5 ranked
**Verify**: Correct sorting by score

---

### Scenario 4: Scoring Accuracy Test

#### Job Description Example
```
Senior React Developer

Requirements:
- 5+ years React experience
- TypeScript proficiency
- State management (Redux/Context)
- Testing frameworks (Jest, React Testing Library)

Responsibilities:
- Build scalable React applications
- Lead code reviews
- Mentor junior developers
```

#### Expected Question Examples
1. "Describe your experience with React Hooks..."
2. "How do you manage state in large applications?"
3. "What's your approach to testing React components?"
4. "Explain a challenging React bug you solved..."
5. "Why does this position interest you?"

#### Scoring Expectations

**High Score (80+) Answer Example**:
```
"I have 6 years of professional React experience. I've built 
and maintained 3 large-scale applications with 100K+ daily users.
I'm proficient with React Hooks (useState, useEffect, useContext),
use TypeScript for all projects, manage state with Redux and 
Context API depending on complexity, and maintain 85%+ test 
coverage using Jest and React Testing Library. I've led code 
reviews for a team of 5 developers and optimized app performance 
by 40% through lazy loading and code splitting."
```

**Medium Score (50-70) Answer Example**:
```
"I've worked with React for about 3 years. I use Hooks regularly
and know Context API. I've used Redux in some projects but mainly
use useState for simple state management. I write some tests but
not consistently. I know TypeScript but don't use it everywhere."
```

**Low Score (20-40) Answer Example**:
```
"I know React. I've used it in a few projects. I can write 
components."
```

---

## Manual Testing Checklist

### Backend API Testing (Postman)

**1. Create Assessment**
```
POST /jd/assessment/start
Headers: Authorization: Bearer {token}
Body: { "job_description_id": 5 }
Expected: 201 Created, returns questions
```

**2. Submit Assessment**
```
POST /jd/assessment/123/submit
Headers: Authorization: Bearer {token}
Body: {
  "answers": [
    { "question_index": 0, "answer": "..." },
    ...
  ]
}
Expected: 200 OK, score returned (0-100)
```

**3. Get Assessment Detail**
```
GET /jd/assessment/123
Expected: 200 OK, full Q&A with answers
```

**4. Get Leaderboard**
```
GET /jd/job/5/assessments
Expected: 200 OK, sorted by score DESC
```

### Frontend Component Testing

**1. AssessmentForm Component**
- [ ] Questions render without errors
- [ ] Text areas accept input
- [ ] Submit button works
- [ ] Loading state shows during submission
- [ ] Results display with correct score
- [ ] Auto-closes after 3 seconds

**2. RecruiterDashboard Component**
- [ ] Leaderboard tab appears
- [ ] Job selection works
- [ ] Leaderboard loads correctly
- [ ] Ranking badges display
- [ ] Color coding matches scores
- [ ] Modal opens and closes
- [ ] Detail view shows Q&A

### Database Verification

**Check Assessment Records**
```sql
SELECT 
  a.id,
  u.full_name,
  jd.title,
  a.score,
  a.is_completed,
  a.completed_at
FROM assessments a
JOIN users u ON a.candidate_id = u.id
JOIN job_descriptions jd ON a.job_description_id = jd.id
ORDER BY a.score DESC;
```

Expected: Scores properly saved, completed_at filled

---

## Performance Testing

### Load Test
- Submit 10 assessments simultaneously
- Expected: All process without errors
- Scoring should complete within 20 seconds

### Database Query Test
- Get leaderboard with 100 assessments
- Expected: Loads in < 1 second
- Check query with EXPLAIN QUERY PLAN

### API Response Time
- Submit assessment: 5-15 seconds (includes AI call)
- Get leaderboard: < 1 second
- Get assessment detail: < 500ms

---

## Accessibility Testing

- [ ] Form labels descriptive
- [ ] Keyboard navigation works
- [ ] Color alone doesn't convey info (badges + text)
- [ ] Progress bar has text equivalent (percentage)
- [ ] Modal can be closed with Escape key
- [ ] Error messages clear

---

## Browser Compatibility

Test on:
- [ ] Chrome/Chromium (latest)
- [ ] Firefox (latest)
- [ ] Safari (latest)
- [ ] Mobile Safari (iOS)
- [ ] Chrome Mobile (Android)

---

## Regression Testing

After any changes, verify:
1. CV upload still works
2. Job browsing not affected
3. Applications can still be created
4. Assessment questions still generate
5. Scoring still produces valid output
6. Recruiter dashboard leaderboard still loads
7. Modal still displays Q&A correctly

---

## Success Criteria

### Candidate Perspective ✅
- Candidate can apply to job in < 30 seconds
- Assessment appears immediately after applying
- Questions are relevant to job
- Assessment submission completes in < 30 seconds
- Score and feedback display clearly
- Application status updates automatically

### Recruiter Perspective ✅
- Can view all assessments per job
- Leaderboard shows candidates ranked by score
- Scores are consistent and fair
- Can read candidate answers in detail modal
- Can easily compare top candidates

### System Perspective ✅
- No database errors
- AI scoring returns valid scores
- Fallback scoring works if API down
- All timestamps recorded correctly
- No duplicate assessments created
- Proper authorization on all endpoints

---

## Known Limitations

1. No retake capability (design choice)
2. No time limit on assessments
3. Feedback shown only in modal (could add to results page)
4. No email notifications (future feature)
5. Scores not directly comparable across jobs (job difficulty varies)

---

## Troubleshooting

**Issue**: Assessment won't submit
- Check: Network connection
- Check: Answer not empty
- Check: Browser console for errors
- Try: Refresh page and resubmit

**Issue**: Score seems wrong
- Check: Job description is complete
- Check: Answers were relevant
- Try: Check AI provider configuration
- Note: Fallback scoring is simpler than AI

**Issue**: Leaderboard shows no candidates
- Check: Assessments are marked completed
- Check: Job ID is correct
- Try: Refresh page
- Try: Check database directly

**Issue**: API timeout
- Check: AI provider API is responding
- Try: Check rate limits
- Try: Wait 30 seconds and retry
- Note: Fallback scoring will trigger after timeout
