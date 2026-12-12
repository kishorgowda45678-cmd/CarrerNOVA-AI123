# CarrerNova AI — Complete Full-Stack Project

A job portal built with Node.js, Express, MongoDB, vanilla HTML/CSS/JavaScript and the OpenAI Responses API for PDF resume analysis.

## Features

- Public applicant and employer registration using personal email addresses.
- Secure password hashing with bcrypt and JWT authentication.
- MongoDB persistence.
- 40 Indian companies and 520 generated job listings (13 roles/listings per company).
- Job search and company directory.
- PDF resume upload and AI extraction of skills, education, experience, strengths and recommendations.
- Deterministic skill overlap scores comparing extracted resume skills with job requirements.
- Candidate applications and automatic `Shortlisted` status when every required job skill matches.
- Resume PDF is held in memory for analysis and is not saved as an uploaded file on this server.
- No Data Analyst or Data Analysis jobs are included.

## Requirements

- Node.js 18 or later
- MongoDB Community Server running locally, or a MongoDB connection URI
- OpenAI API key for the AI resume analyzer

## Windows setup

1. Extract this ZIP.
2. Open the extracted `CarrerNova_AI_Complete` folder in VS Code.
3. Open Terminal > New Terminal.
4. Install packages:

   ```powershell
   npm.cmd install
   ```

5. Create your environment file by copying `.env.example` to `.env`.
6. Open `.env`. Keep MongoDB URI as:

   ```env
   MONGODB_URI=mongodb://127.0.0.1:27017/carrernova_ai_complete
   ```

7. Add your OpenAI API key after `OPENAI_API_KEY=`. Do not share this key or put it in `public/app.js`.
8. Set a private, long JWT secret in `JWT_SECRET`.
9. Start MongoDB Community Server.
10. Seed the database once:

   ```powershell
   npm.cmd run seed
   ```

   The seed script is additive and does not delete existing collections. If the demo users already exist, it skips creating the sample dataset.

11. Start the application:

   ```powershell
   npm.cmd start
   ```

12. Open http://localhost:3000

## Demo accounts

The seed creates these accounts only when the demo accounts do not already exist:

- Applicant: `applicant@carrernova.local` / `Applicant@123`
- Employer: `employer@carrernova.local` / `Employer@123`

You can also register using your own email and password. Email addresses must be unique.

## AI resume analyzer

1. Register or log in as an Applicant.
2. Open **AI Resume Analyzer**.
3. Select a PDF resume (maximum 8 MB).
4. Click **Analyze resume with AI**.
5. The server sends the PDF to the OpenAI Responses API, parses the structured resume findings, and compares extracted skills with jobs stored in MongoDB.

The AI feature requires a valid API key and API access. API usage may incur charges. If the key is missing or invalid, the UI displays an error rather than fabricating an AI result.

## API endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/jobs`
- `GET /api/companies`
- `POST /api/profiles` (authenticated applicant)
- `GET /api/profiles/me`
- `POST /api/resume/analyze` (authenticated applicant, multipart field `resume`)
- `GET /api/resume/latest`
- `POST /api/jobs/:id/apply` (authenticated applicant)
- `GET /api/applications/me`
- `GET /api/employer/applications` (returns applications for jobs posted by that employer)

## Important notes

- This ZIP is a fresh complete project. It does not contain or overwrite your existing local MongoDB database.
- If you want to keep using the existing database, set `MONGODB_URI` to its current database name. The seed script does not clear existing records.
- Demo employer applications are returned for jobs posted by that employer. Seeded sample jobs are not assigned to a demo employer account.
- Resume matching is based on the skills extracted by AI and exact normalized overlap with each job's required skills. It is an assistive screening signal, not a hiring decision.
- Do not commit `.env` or share API keys.