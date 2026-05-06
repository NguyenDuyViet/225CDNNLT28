# AI CV Analysis and Recruitment System

Web application for analyzing candidate CVs against job descriptions. The system can upload or paste CV text, compare it with a job description, calculate a match score, show missing skills, generate interview questions, and provide dashboards for candidates, recruiters, and admins.

## Tech Stack

- Backend: FastAPI, SQLAlchemy, MySQL, JWT authentication
- Frontend: React, Vite, Tailwind CSS, Axios
- AI mode: mock mode by default, optional OpenAI or Gemini API support

## Project Structure

```text
.
+-- backend/      FastAPI API server
+-- frontend/     React + Vite client
+-- FlowCV.png    CV analysis flow image
+-- Usecase.png   Use case diagram
```

## Requirements

Install these before running the project:

- Python 3.11+
- Node.js 18+
- MySQL 8+
- Git

## 1. Clone the Repository

```bash
git clone <your-repository-url>
cd 225CDNNLT28
```

## 2. Prepare MySQL

Create the database before starting the backend:

```sql
CREATE DATABASE cv_recruitment CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

The backend creates tables automatically when it starts.

## 3. Run the Backend

Open a terminal in the project root:

```bash
cd backend
python -m venv .venv
```

Activate the virtual environment.

Windows PowerShell:

```powershell
.\.venv\Scripts\Activate.ps1
```

macOS/Linux:

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

Create a file named `.env` inside the `backend` folder:

```env
APP_NAME="AI CV Analysis and Recruitment System"
ENVIRONMENT=development
DEBUG=false
API_V1_PREFIX=/api/v1

MYSQL_HOST=localhost
MYSQL_PORT=3306
MYSQL_USER=root
MYSQL_PASSWORD=
MYSQL_DATABASE=cv_recruitment

JWT_SECRET_KEY=change-this-secret-key
JWT_ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=1440

AI_PROVIDER=mock
OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
GEMINI_API_KEY=
GEMINI_MODEL=gemini-1.5-flash
```

Start the backend:

```bash
uvicorn app.main:app --reload
```

Backend URLs:

- API: `http://localhost:8000`
- Swagger docs: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/health`

## 4. Run the Frontend

Open a second terminal in the project root:

```bash
cd frontend
npm install
```

Optional: create `frontend/.env` if your backend URL is different:

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

Start the frontend:

```bash
npm run dev
```

Frontend URL:

```text
http://localhost:5173
```

## 5. How to Use

1. Open `http://localhost:5173`.
2. Register a new account.
3. Choose a role: `candidate`, `recruiter`, or `admin`.
4. Upload or paste CV content.
5. Add a job description.
6. Run analysis and view the result.
7. Recruiters can view candidate rankings.
8. Admins can manage users and reports.

## AI Provider Options

The project works without an AI key using:

```env
AI_PROVIDER=mock
```

To use OpenAI:

```env
AI_PROVIDER=openai
OPENAI_API_KEY=your_openai_key
OPENAI_MODEL=gpt-4o-mini
```

To use Gemini:

```env
AI_PROVIDER=gemini
GEMINI_API_KEY=your_gemini_key
GEMINI_MODEL=gemini-1.5-flash
```

Restart the backend after changing `.env`.

## Useful Commands

Backend:

```bash
cd backend
uvicorn app.main:app --reload
```

Frontend:

```bash
cd frontend
npm run dev
```

Build frontend:

```bash
cd frontend
npm run build
```

Lint frontend:

```bash
cd frontend
npm run lint
```

## Common Problems

### `DEBUG` validation error

Use `DEBUG=false` or `DEBUG=true`. Do not use values like `release`.

### Bcrypt password error

If you see an error like `password cannot be longer than 72 bytes`, reinstall backend dependencies:

```bash
cd backend
pip install -r requirements.txt
```

The project pins `bcrypt==4.0.1` for compatibility with `passlib`.

### MySQL connection error

Check that:

- MySQL is running.
- The `cv_recruitment` database exists.
- `MYSQL_USER` and `MYSQL_PASSWORD` in `backend/.env` are correct.

### Frontend cannot call backend

Check that:

- Backend is running on `http://localhost:8000`.
- Frontend `.env` has `VITE_API_BASE_URL=http://localhost:8000/api/v1`.
- You restarted `npm run dev` after changing frontend `.env`.

## Screenshots / Diagrams

Use case diagram:

![Use case diagram](Usecase.png)

CV flow:

![CV flow](FlowCV.png)
