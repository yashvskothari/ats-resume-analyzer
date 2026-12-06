
# ATS-Lens – AI-Powered Resume Analyzer

ATS-Lens is an AI-powered resume analysis platform designed to help candidates understand how well their resumes align with specific job descriptions.

The platform aims to analyze resume content, identify relevant skills, detect skill gaps, and provide actionable suggestions to improve job compatibility.

The project follows a hybrid approach combining rule-based algorithms, Natural Language Processing (NLP), Machine Learning (ML), and Large Language Models (LLMs).

---

## Project Objectives

- Extract structured information from PDF and DOCX resumes.
- Analyze job descriptions and identify important requirements.
- Extract technical and professional skills.
- Compare resume skills with job requirements.
- Calculate a transparent, deterministic ATS matching score.
- Identify missing skills and areas for improvement.
- Generate meaningful recommendations for resume improvement.
- Maintain a clean and interactive user experience.

---

## Technology Stack

### Frontend
- React.js
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios
- Lucide React
- Recharts
- Framer Motion

### Backend (Planned)
- Node.js
- Express.js
- TypeScript

### AI Engine
- Python
- FastAPI
- PyMuPDF
- python-docx
- spaCy (planned)
- TF-IDF (planned)
- Sentence Transformers (planned)

### Database (Planned)
- PostgreSQL
- Prisma ORM

---

## Project Architecture

The planned architecture follows a modular approach:

```text
ATS-Lens/
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── components/
│   │   │   ├── common/
│   │   │   ├── dashboard/
│   │   │   └── layout/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── hooks/
│   │   ├── types/
│   │   ├── App.tsx
│   │   └── main.tsx
│   └── package.json
│
├── ai-engine/
│   ├── app/
│   │   ├── extractors/
│   │   ├── parsers/
│   │   ├── preprocessing/
│   │   └── schemas/
│   ├── main.py
│   └── requirements.txt
│
├── backend/                 # Planned
│
├── .gitignore
└── README.md
```

### System Workflow

```text
                 USER
                   |
                   v
          REACT FRONTEND
                   |
                   v
          NODE.JS + EXPRESS
             (Planned)
                   |
                   v
           PYTHON FASTAPI
                   |
          -------------------
          |                 |
          v                 v
     RESUME PARSER     JD ANALYZER
          |                 |
          v                 v
      STRUCTURED       EXTRACTED JOB
       RESUME DATA      REQUIREMENTS
          |                 |
          --------+--------
                  |
                  v
          ATS MATCHING ENGINE
                  |
                  v
           MATCHING RESULTS
                  |
                  v
          ANALYSIS DASHBOARD
```

---

## Core Features

### 1. Resume Parsing
- PDF and DOCX document support.
- Resume text extraction.
- Text preprocessing and cleaning.
- Section identification.
- Extraction of personal details, education, skills, experience, projects and certifications.

### 2. Job Description Analysis
- Extract required skills.
- Identify qualifications and experience requirements.
- Detect important technical keywords.
- Categorize job requirements.

### 3. NLP Integration
- Text processing using spaCy.
- Skill and entity extraction.
- Keyword analysis.
- Semantic text understanding.

### 4. Machine Learning Integration
- TF-IDF-based text similarity.
- Sentence Transformers for semantic similarity.
- Feature-based resume and job description comparison.

### 5. ATS Matching Engine
- Resume-to-job-description comparison.
- Skill matching.
- Missing skill identification.
- Deterministic ATS score calculation.
- Explainable evaluation results.

### 6. AI-Powered Recommendations
- Resume improvement suggestions.
- Skill-gap analysis.
- Recommendations for better job alignment.

---

## Installation and Setup

### Prerequisites

Install the following before running the project:

- Node.js and npm
- Python 3.10 or later
- Git
- VS Code (recommended)

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR-USERNAME/ATS-Lens.git
cd ATS-Lens
```

Replace `YOUR-USERNAME` with your GitHub username.

### 2. Frontend Setup

Navigate to the frontend directory:

```bash
cd frontend
```

Install dependencies:

```bash
npm install
```

Start the Vite development server:

```bash
npm run dev
```

Open the local URL displayed in your terminal, usually:

```text
http://localhost:5173
```

### 3. Python AI Engine Setup

Open another terminal from the project root:

```bash
cd ai-engine
```

Create a virtual environment:

```bash
python -m venv venv
```

Activate it on Windows PowerShell:

```powershell
.\venv\Scripts\Activate.ps1
```

Install Python dependencies:

```bash
pip install -r requirements.txt
```

Start the FastAPI server:

```bash
uvicorn main:app --reload
```

The AI engine will run at:

```text
http://127.0.0.1:8000
```

FastAPI interactive documentation:

```text
http://127.0.0.1:8000/docs
```

---

## API Endpoints

### Currently Implemented

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/v1/resume/parse` | Upload and parse a PDF or DOCX resume |
| POST | `/api/v1/job/analyze` | Analyze a job description |
| POST | `/api/v1/match` | Compare parsed resume data and a job description |
| POST | `/api/v1/analyze` | Full pipeline: parse + match + score + recommendations |
| GET | `/api/v1/health` | Check service health |

The Node.js backend (port 5000) exposes `/api/v1/analyze` (multipart: `file`, `jobDescription`), `/api/v1/job/analyze`, `/api/v1/match` and `/api/health`, and proxies them to the AI engine.

---|---|---|
| POST | `/api/v1/job/analyze` | Analyze a job description |
| POST | `/api/v1/match` | Compare resume and job requirements |
| GET | `/api/v1/health` | Check service health |

Planned endpoints are subject to implementation and may change.

---

## Development Roadmap

- [x] Initialize React + TypeScript frontend.
- [x] Create initial dashboard interface.
- [x] Implement resume upload interface.
- [x] Add frontend file validation.
- [x] Initialize Python FastAPI AI engine.
- [x] Implement initial resume parsing pipeline.
- [ ] Improve parser validation and accuracy.
- [x] Build Node.js + Express backend.
- [x] Integrate frontend with backend.
- [x] Integrate Node.js with Python AI engine.
- [x] Develop Job Description Analyzer.
- [ ] Integrate spaCy NLP.
- [ ] Integrate TF-IDF and Sentence Transformers.
- [x] Develop ATS Matching Engine.
- [x] Implement scoring and explainability.
- [ ] Integrate PostgreSQL and Prisma.
- [ ] Implement user authentication and analysis history.
- [ ] Testing and deployment.

---

## Design Philosophy

ATS-Lens follows a professional, minimal and productivity-focused interface.

Design principles:
- Structured layouts.
- Clear visual hierarchy.
- Solid surfaces and subtle borders (dark UI kit: near-black canvas, white primary buttons, pink accent).
- Minimal decorative effects.
- Readable typography.
- Data-focused visualizations.

The interface avoids generic glassmorphism-heavy styling.

---

## Security and Privacy

- Environment variables and credentials must never be committed.
- Uploaded resumes should be handled securely.
- Sensitive user information should not be exposed in logs.
- API endpoints should implement appropriate input validation.
- Production deployments should use HTTPS and secure configuration.

---

## Contribution

This project is currently under active development.

Contributions, suggestions and feedback are welcome.

For major changes, consider opening an issue before submitting a pull request.

---

## License

This project is currently a personal development project.

A license can be added when the distribution and reuse terms are decided.

---

**ATS-Lens – Understand your resume. Identify your gaps. Improve your opportunities.**
