# CORS & 422 Error Debugging Guide

## Issues Fixed

### 1. Backend CORS Configuration (main.py)
**Problem:** CORS headers not being sent properly for error responses
**Fix:** Enhanced CORSMiddleware configuration with:
- Explicit methods: GET, POST, PUT, DELETE, OPTIONS, PATCH
- exposed_headers: ["*"] for response headers
- max_age: 600 for preflight caching
- Added localhost:3000 to allowed origins

### 2. Application Response Serialization (application_service.py)
**Problem:** 422 error on `/jd/my-applications` GET endpoint
**Fix:** Changed `to_response()` to return properly typed `ApplicationResponse` object instead of dict

### 3. Frontend Error Handling (BrowseJobs.jsx & api.js)
**Problem:** Poor error logging making it hard to debug
**Fix:** 
- Added Content-Type header to axios
- Enhanced error logging with full details
- Better error messages for users

## Testing Steps

### Step 1: Restart Backend
```bash
# Kill the current uvicorn process and restart
cd backend
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

### Step 2: Check Backend Logs
Look for any errors in the terminal output. You should NOT see:
- `422 Unprocessable Entity` errors
- Validation errors when returning application data
- AttributeError related to datetime serialization

### Step 3: Test CORS Preflight
In browser DevTools Network tab, check OPTIONS request to `/api/v1/jd/assessment/start`:
- Status should be 200 or 204
- Response headers should include: `Access-Control-Allow-Origin: http://localhost:5173`
- Response headers should include: `Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS, PATCH`

### Step 4: Test the Full Flow
1. Login as a candidate
2. Go to "Browse Jobs" page  
3. Click "View Details & Apply" on a job
4. Enter optional cover letter
5. Click "Apply Now"
   - Check browser console for logs starting with "Applying to job:"
   - Should see `Application created:` with application object
6. Assessment should start automatically
   - Check browser console for logs starting with "Starting assessment for jobId:"

### Step 5: Browser Console Debugging
Expected console output (no errors):
```
Applying to job: 1
Application created: {id: 1, candidate_id: 1, job_description_id: 1, status: "pending", ...}
Starting assessment for jobId: 1
Assessment created: {id: 1, application_id: 1, questions: [...], is_completed: false, created_at: "..."}
```

### Step 6: If Still Getting Errors

#### 422 Error on `/my-applications`
- Check that you're logged in (token in localStorage)
- Check backend logs for validation errors
- Try in incognito mode to avoid stale token

#### CORS Error on `/assessment/start`
- Clear browser cache and localStorage
- Check that backend is running on localhost:8000
- Verify backend logs show no errors

#### Network Error / Connection Refused
- Make sure backend is running: `curl http://localhost:8000/health`
- Should return: `{"status":"ok"}`

### Step 7: Advanced Debugging
If using VS Code:
1. Open DevTools (F12)
2. Go to Network tab
3. Filter by "jd" (to show job description endpoints)
4. Perform the apply action
5. Check each request:
   - Look for 422, 401, 403, 500 errors
   - Expand response tab to see error messages
   - Check Headers tab for Authorization header

## Common Error Messages & Solutions

| Error | Cause | Solution |
|-------|-------|----------|
| 422 Unprocessable Entity | Request/response validation failed | Check console logs for details, restart backend |
| 401 Unauthorized | No valid auth token | Login again |
| 403 Forbidden | User role not allowed | Check user role in database |
| CORS policy blocked | Missing CORS headers | Restart backend with new config |
| 400 Bad Request on /assessment/start | Need to apply to job first | Apply to job before starting assessment |

## Files Modified

1. `backend/app/main.py` - Enhanced CORS configuration
2. `backend/app/services/application_service.py` - Fixed response serialization
3. `backend/app/schemas/application.py` - Simplified ConfigDict
4. `frontend/src/services/api.js` - Added Content-Type header
5. `frontend/src/pages/candidate/BrowseJobs.jsx` - Better error handling and logging

## Next Steps if Issues Persist

1. Check if backend migration is complete: `alembic current`
2. Verify database has users and job descriptions
3. Check that user is logged in with correct role (candidate)
4. Look for any unhandled exceptions in backend logs

