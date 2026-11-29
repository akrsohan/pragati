# Pragati — CSE Skill Development & Progress Tracking Platform

**Pragati** is a skill development and progress tracking platform designed to help Computer Science and Engineering (CSE) students explore technical skills, follow structured learning roadmaps, track their progress, and build a consistent learning habit.

The platform brings skill discovery, guided learning, progress monitoring, challenges, achievements, and AI-assisted learning support together in one place.

**Live Website:** https://pragatii.vercel.app/  
**GitHub Repository:** https://github.com/akrsohan/pragati

---

## 🎯 The Problem

Many CSE students want to improve their technical skills but struggle with knowing where to start and how to progress.

Some common challenges include:

- Not knowing which technical skills to learn.
- Difficulty finding a structured learning path.
- Learning from scattered resources without a clear direction.
- Having no convenient way to measure learning progress.
- Losing motivation due to a lack of visible milestones.
- Difficulty identifying skill gaps and areas that need improvement.

As a result, students may spend time learning without having a clear picture of their progress or next steps.

## 💡 Our Solution

Pragati provides a structured environment where students can explore technical skills, follow learning roadmaps, monitor their progress, and stay motivated.

The platform aims to make skill development more organized, measurable, and accessible.

### How Pragati Works

1. **Explore Skills:** Students discover technical skills and learning opportunities.
2. **Choose a Skill:** Students select a skill they want to develop.
3. **Follow a Roadmap:** Each available skill roadmap provides structured topics and learning steps.
4. **Track Progress:** Students mark completed learning steps and monitor their progress.
5. **Stay Motivated:** Challenges, achievements, and leaderboard features encourage consistent learning.
6. **Get AI Assistance:** Available AI-powered features provide additional learning support.

---

## ✨ Key Features

### 1. Skill Exploration

Students can explore different technical fields and discover skills relevant to their interests and career goals.

The platform includes skill-related learning areas such as:

- Web Development
- Programming
- Cyber Security
- Artificial Intelligence & Data Science
- Competitive Programming
- Mobile Development

The availability of detailed learning roadmaps depends on the skills currently configured in the platform.

### 2. Structured Learning Roadmaps

Pragati provides structured learning roadmaps for supported skills.

The starter skill collection includes:

| Skill | Learning Topics |
|---|---|
| HTML | Semantic HTML, document structure, forms, accessibility, and SEO fundamentals |
| CSS | Selectors, layouts, Flexbox, Grid, responsive design, and animations |
| JavaScript | Fundamentals, DOM manipulation, ES6+, functions, and asynchronous JavaScript |
| React.js | Components, props, state, hooks, routing, and API integration |
| C Programming | Variables, control structures, functions, pointers, structures, and file handling |
| Python | Syntax, data structures, functions, OOP, and file handling |
| Git & GitHub | Version control, commits, branches, merging, and collaboration |
| SQL & Relational Databases | Database fundamentals, queries, joins, relationships, and indexing |

Students can follow the available learning steps in a more organized way instead of learning without a clear structure.

### 3. Progress Tracking

Students can monitor their learning progress through the platform.

Progress tracking helps students:

- See completed and remaining learning steps.
- Understand their progress across supported skills.
- Maintain a record of their learning activities.
- Identify areas that need more attention.

### 4. AI Teacher

Pragati includes an AI-assisted learning feature called **AI Teacher**.

It is designed to help students understand technical topics, ask questions, and receive learning assistance through an AI-powered interface.

### 5. AI Skill Gap Analysis

The platform includes an AI-assisted Skill Gap Analysis feature.

It aims to help students understand potential gaps between their current skills and their learning goals, providing additional insight into areas they may need to improve.

AI-generated suggestions should be treated as guidance rather than guaranteed assessments.

### 6. Challenges & Achievements

Pragati includes challenges and achievement-related features to encourage students to remain consistent with their learning activities.

Students can work toward learning milestones and earn recognition through the platform's gamification system.

### 7. Leaderboard

The leaderboard introduces a competitive element by allowing students to view rankings and compare their progress with other learners.

It aims to encourage participation, consistency, and healthy competition.

### 8. Student Profiles

Students have profile-related features that help represent their learning activities and achievements within the platform.

### 9. Admin Management

Pragati includes administrative functionality for managing platform-related information and supporting the learning environment.

---

## 🤖 AI Integration

AI is used in Pragati to support students during their learning journey.

The platform includes:

- **AI Teacher:** AI-assisted explanations and learning support.
- **AI Skill Gap Analysis:** AI-assisted analysis of potential skill gaps.

The project uses the Google GenAI SDK and Gemini API integration.

AI-generated responses and analysis may not always be fully accurate. Students should use them as supplementary learning assistance and verify important information when necessary.

---

## 🎓 Benefits for Students

Pragati is designed to make technical skill development more structured and manageable.

| Student Challenge | How Pragati Helps |
|---|---|
| Don't know what to learn | Skill exploration helps students discover technical areas |
| No clear learning direction | Available roadmaps organize learning into steps |
| Difficult to measure progress | Progress tracking makes learning progress visible |
| Lose motivation | Challenges and achievements encourage consistency |
| Want additional learning support | AI Teacher provides AI-assisted guidance |
| Unsure about skill gaps | AI Skill Gap Analysis offers additional insights |
| Need motivation through competition | Leaderboard encourages healthy competition |

---

## 🌱 Sustainable Development Goals (SDGs)

Pragati primarily aligns with:

### SDG 4 — Quality Education

Pragati supports more accessible and structured skill development by helping students discover learning opportunities, follow organized roadmaps, and monitor their progress.

### SDG 8 — Decent Work and Economic Growth

By encouraging students to develop relevant technical skills, Pragati aims to support their long-term preparation for future career opportunities.

These are the project's intended contributions. They should not be interpreted as measured or independently verified social impact.

---

## 🛠️ Technology Stack

Pragati is developed using the following technologies:

| Technology | Purpose |
|---|---|
| React 19 | Frontend user interface |
| TypeScript | Type-safe development |
| Vite | Development server and build tooling |
| Tailwind CSS | Styling and responsive layouts |
| Node.js | Server-side runtime |
| Express.js | Backend API |
| Supabase | Backend services and data management |
| Google GenAI SDK | Gemini API integration |
| React Router | Client-side navigation |
| Lucide React | Icons |

---

## 🚀 Getting Started

Follow these instructions to run Pragati locally.

### Prerequisites

Make sure you have installed:

- Node.js
- npm
- Git

### 1. Clone the Repository

```bash
git clone https://github.com/akrsohan/pragati.git
```

### 2. Navigate to the Project Directory

```bash
cd pragati
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory.

Use the following variables as a reference:

```env
GEMINI_API_KEY=your_gemini_api_key
APP_URL=http://localhost:5173
VITE_SUPABASE_URL=your_supabase_project_url
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key
```

Use your own valid API credentials. Never commit private API keys or service-role credentials to a public repository.

Refer to `.env.example` for the environment variables expected by the project.

### 5. Start the Development Server

```bash
npm run dev
```

The development script starts the application and its associated server.

### 6. Build for Production

```bash
npm run build
```

### Additional Commands

```bash
npm run preview
```

```bash
npm run lint
```

---

## 📁 Project Structure

The project is organized into frontend, backend, and supporting application modules.

```text
pragati/
├── src/
│   ├── components/
│   ├── pages/
│   ├── lib/
│   └── ...
├── public/
├── server.ts
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
├── vercel.json
├── .env.example
└── README.md
```

The structure above provides a high-level overview. Individual modules may contain additional files and folders.

---

# 🏆 STEM2Connect AI Hackathon 2026

## Hackathon Information

**Event:** STEM2Connect AI Hackathon 2026  
**Primary Track:** Education  
**Project:** Pragati — CSE Skill Development & Progress Tracking Platform

### Problem Statement

CSE students often struggle to identify the right technical skills to learn, follow structured learning paths, measure their progress, and stay motivated throughout their learning journey.

Pragati addresses these challenges by bringing skill exploration, structured roadmaps, progress tracking, gamification, and AI-assisted learning support into one platform.

### Proposed Approach

Pragati aims to make technical skill development more organized and accessible through a unified learning environment.

Students can explore available skills, follow learning roadmaps, track completed steps, participate in challenges, and use AI-assisted learning features.

## Existing Project Disclosure

**Pragati is an existing project that was developed before STEM2Connect AI Hackathon 2026.**

The project is being submitted in its existing state. No new features or major development changes have been added specifically for this hackathon submission.

The existing platform, its features, and its development work are presented transparently as prior work.

## AI Usage & Disclosure

AI is part of Pragati's learning support system.

### AI Features in the Project

- AI Teacher — provides AI-assisted learning support.
- AI Skill Gap Analysis — offers AI-assisted insights into potential skill gaps.

### AI Technology

- Google GenAI SDK
- Gemini API

AI-powered features are intended to support students, not replace independent learning or guarantee the accuracy of every generated response.

### AI Development Assistance

AI-assisted development tools may be used during software development for tasks such as coding assistance, debugging, and problem-solving. AI-generated suggestions are reviewed and incorporated as part of the development workflow.

The project is submitted as an existing project; this disclosure does not imply that new AI features were developed specifically for the hackathon.

---

## 🔮 Future Scope

Pragati has the potential to grow into a more comprehensive student skill development platform.

Possible future improvements include:

- More technical skills and detailed learning roadmaps.
- Personalized learning recommendations.
- Adaptive learning roadmaps based on student progress.
- More detailed progress analytics.
- Additional AI-assisted learning tools.
- Expanded challenges and gamification.
- Improved student portfolios and achievement tracking.
- More learning resources and guided practice opportunities.

These are potential future improvements, not claims about features currently available in the platform.

---

## 👨‍💻 Project Information

**Project Name:** Pragati  
**Developer:** Md Shohan Ali  
**GitHub:** https://github.com/akrsohan  
**Repository:** https://github.com/akrsohan/pragati  
**Live Website:** https://pragatii.vercel.app/

---

## 📌 Final Note

Pragati is built around a simple idea: students should have a clearer direction, a structured learning path, and a way to understand their progress while developing technical skills.

By combining skill exploration, learning roadmaps, progress tracking, gamification, and AI-assisted support, Pragati aims to make the learning journey more organized and engaging.

**Learn with direction. Track your progress. Keep moving forward.**
