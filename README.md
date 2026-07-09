# CareerOS — The AI-Powered Career Operating System

CareerOS is a state-of-the-art, AI-driven career management platform designed to automate and optimize the modern job application and professional growth pipeline. Combining real-time LLM intelligence, interactive 3D interfaces, and cookie-based secure session management, CareerOS serves as an all-in-one command center for career trajectory optimization.

---

## Key Features

- **ATS Matcher & Analyzer**: Deep-scans resumes against custom job descriptions to calculate alignment scores, identify keyword gaps, and output tailoring suggestions.
- **AI Resume Optimizer**: Section-by-section resume rewriting and scoring utilizing Gemini AI, enabling immediate comparison and PDF downloads.
- **Dynamic Career Roadmap**: Interactive step-by-step career timeline checklist deep-linked to mock interview rounds.
- **AI Application Tracker**: Full-funnel job pipeline manager supporting wishlist, applied, interviewing, and offer states.
- **Real-Time Career Analytics**: Detailed metrics, historical snapshot timelines, and productivity logs displaying application velocity.
- **Nexus Copilot**: Keyboard-accessible AI chat assistant integrated into the platform shell to answer roadmap and career queries.
- **3D Skill Planets Galaxy**: WebGL-rendered orbital solar system representing the user's active and recommended skills.

---

## AI Features

- **Conversational Interview Coach**: Adaptive technical, behavioral, and system design simulator featuring dynamic persona responses, time tracking, and professional transitions.
- **Flexible Provider Abstraction**: Pluggable interview provider architecture allowing seamless switching between local and remote LLM nodes.
- **Automated Score Generation**: Instant analysis scoring for resume quality, job alignment, and mock interview answers.

---

## Tech Stack

- **Framework**: [Next.js 14](https://nextjs.org/) (App Router, Server Components, Route Handlers, Edge Middleware)
- **Runtime & DB**: [Supabase](https://supabase.com/) (SSR, Auth, PostgreSQL Database, Row-Level Security)
- **UI & Animation**: [Tailwind CSS](https://tailwindcss.com/), [Framer Motion](https://www.framer.com/motion/)
- **3D Graphics**: [Three.js](https://threejs.org/) ([React Three Fiber / Drei](https://r3f.docs.pmnd.rs/))
- **AI Engine**: Google Gemini API via Google AI Studio
- **Utilities**: `jspdf` (dynamic PDF generation), `pdf-parse` (resume parsing)

---

## Architecture & Data Flow

CareerOS utilizes a Next.js Server Components architecture. Live database reads are executed on the server, minimizing client-side waterfall fetches. Data-modifying queries (e.g. applications logging, resume rewrites) route through API endpoints wrapped in try-catch error boundaries.

```
[Client App] ──> [Next.js Middleware] ──> [Server Route Handler]
      │                                             │
      └──> [Supabase SSR Cookies] ──> [PostgreSQL / RLS]
      │
      └──> [Gemini API] ──> [AI Synthesis & Tailoring Output]
```

---

## Folder Structure

```
career-os/
├── app/                      # App Router layouts, sitemaps, robots, and page views
│   ├── api/                  # Serverless Route handlers (ATS, Resume, copilot, etc.)
│   └── (auth)/               # Login & Signup pages
├── components/               # Navbars, sections, 3D orbits, and UI elements
├── hooks/                    # Custom React hooks (useAuth, useReducedMotion)
├── lib/                      # Supabase server/client connections & Gemini AI models
├── public/                   # favicons (vector icon.svg & fallback favicon.ico)
└── types/                    # System typings (interviews, applications)
```

---

## Installation Guide

### Prerequisites
- Node.js 18.x or 20.x
- npm 9.x or higher
- Supabase Project Database

### Setup Instructions

1. **Clone the Repository**
   ```bash
   git clone https://github.com/your-username/career-os.git
   cd career-os
   ```

2. **Install Dependencies**
   ```bash
   npm install
   ```

3. **Configure Environment Variables**
   Copy the environment variables template file to your local env file:
   ```bash
   cp .env.example .env.local
   ```
   Open `.env.local` and populate the keys with your Supabase credentials and Google Gemini API key.

4. **Running Locally**
   Start the development server on localhost:3000:
   ```bash
   npm run dev
   ```

5. **Building for Production**
   Compile static pages and serverless traces:
   ```bash
   npm run build
   ```

---

## Environment Variables Configuration

The following variables must be configured in `.env.local` for production:

```env
# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here

# Gemini AI Configuration
GEMINI_API_KEY=your-gemini-api-key-here
```

---

## Deployment

Deploying CareerOS to Vercel is seamless:
1. Push your code repository to GitHub.
2. Link your repository in your Vercel Dashboard.
3. Configure the environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `GEMINI_API_KEY`) in the Vercel project settings.
4. Deploy. Vercel automatically detects the Next.js workspace and compiles the routes.

---

## Future Roadmap

- **Multi-Resume Profiles**: Supporting multiple resume uploads and versions tailored for different job functions (e.g. Frontend vs Product Manager).
- **Automated Job Applications**: Browser extension integration to auto-apply to roles from LinkedIn or Indeed, sync applications directly with CareerOS dashboard.
- **Detailed Skill Learning Paths**: Dynamic integration of online courses (e.g. Coursera, Udemy) matching recommended roadmap gaps.

---

## License

This project is licensed under the MIT License - see the LICENSE file for details.

---

## Contact

CareerOS Dev Team — developers@careeros.ai
Project Link: [https://github.com/your-username/career-os](https://github.com/your-username/career-os)
