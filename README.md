# Trustle - Your Digital Shield Against Misinformation

<div align="center">

![Trustle Banner](https://img.shields.io/badge/Trustle-AI%20Powered%20Verification-blue?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-Production%20Ready-success?style=for-the-badge)
![Version](https://img.shields.io/badge/Version-1.0.0-blue?style=for-the-badge)

**Live Application:** [https://trustle-475807.web.app](https://trustle-475807.web.app)

</div>

## 📋 Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Technology Stack](#technology-stack)
- [Architecture](#architecture)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [Development](#development)
- [Deployment](#deployment)
- [Project Structure](#project-structure)
- [Features in Detail](#features-in-detail)
- [API Integration](#api-integration)
- [Security](#security)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## 🎯 Overview

**Trustle** is an AI-powered misinformation detection and content verification platform that uses advanced multi-agent AI systems to analyze web content, images, and sources. Built with React, TypeScript, and Firebase, Trustle provides users with actionable intelligence briefs to help them make informed decisions about the content they encounter online.

### Key Capabilities

- **Multi-Modal Content Analysis**: Analyzes URLs, text, and images
- **Source Credibility Assessment**: Evaluates trustworthiness using multiple factors
- **AI-Powered Pipeline**: Uses specialized AI agents for comprehensive analysis
- **Real-Time Intelligence Briefs**: Generates actionable reports with risk assessment
- **Cloud-Based Storage**: Secure, persistent data storage across devices
- **User Authentication**: Secure login with email/password and Google OAuth

## ✨ Features

### Core Features

1. **Content Ingestion Agent**
   - Extracts textual content from web URLs
   - Processes images and video frames
   - Uses Google Search API for content retrieval

2. **Textual Analysis Agent**
   - Summarizes content in 3-4 sentences
   - Extracts named entities (people, organizations, locations)
   - Analyzes sentiment (Positive, Negative, Neutral)
   - Identifies top keywords and topics

3. **Emotion Analysis Agent**
   - Detects dominant emotions (Anger, Fear, Joy, Sadness, Surprise, Neutral, Mixed)
   - Assesses emotional manipulation levels (Low, Medium, High)
   - Identifies content designed to provoke emotional reactions

4. **Visual Analysis Agent**
   - Analyzes images and video frames
   - Detects digital manipulation flags
   - Identifies objects and provides detailed descriptions

5. **Source Intelligence Agent**
   - Evaluates domain credibility using multiple factors:
     - Fact-checking ratings
     - Author transparency
     - Editorial policies
     - Citation by reputable sources
     - Known bias detection
   - Generates trust scores (0-100)
   - Provides evidence-based assessments

6. **Final Synthesis Agent**
   - Combines all analysis results
   - Generates actionable intelligence briefs
   - Identifies risks and opportunities
   - Provides confidence scores

### User Features

- **Authentication System**
  - Email/password registration and login
  - Google OAuth integration
  - Anonymous/demo login option
  - Secure session management

- **History Management**
  - View past analysis reports
  - Compare multiple reports
  - Search and filter history
  - Export reports

- **Interactive Chat**
  - Follow-up questions about reports
  - AI-powered contextual responses
  - Real-time conversation

- **Global Reports Database**
  - Shared reports across users
  - Comments and ratings system
  - Trending topics detection
  - Community-driven insights

- **Dark/Light Theme**
  - System-aware theme switching
  - Persistent theme preferences
  - Beautiful UI with glassmorphism effects

## 🛠 Technology Stack

### Frontend
- **React 19.1.1** - UI framework
- **TypeScript 5.8.2** - Type safety
- **Vite 6.2.0** - Build tool and dev server
- **TailwindCSS** - Utility-first CSS framework

### Backend & Services
- **Firebase 11.0.2**
  - **Firestore** - Cloud NoSQL database
  - **Authentication** - User management
  - **Hosting** - Static site hosting
- **Google Gemini API 1.20.0** - AI processing

### Development Tools
- **Firebase CLI** - Deployment and emulators
- **Node.js 18+** - Runtime environment
- **TypeScript** - Type checking

## 🏗 Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Frontend (React)                      │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐            │
│  │ AuthPage  │  │ App.tsx   │  │ Landing  │            │
│  └──────────┘  └──────────┘  └──────────┘            │
└───────────────────┬─────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────┐
│                  Firebase Services                       │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐ │
│  │ Authentication│  │  Firestore   │  │   Hosting    │ │
│  └──────────────┘  └──────────────┘  └──────────────┘ │
└───────────────────┬─────────────────────────────────────┘
                    │
                    ▼
┌─────────────────────────────────────────────────────────┐
│              Google Gemini API                           │
│  ┌──────────────────────────────────────────────────┐  │
│  │  Multi-Agent Pipeline:                             │  │
│  │  • Content Ingestion Agent                         │  │
│  │  • Textual Analysis Agent                          │  │
│  │  • Emotion Analysis Agent                          │  │
│  │  • Visual Analysis Agent                           │  │
│  │  • Source Intelligence Agent                       │  │
│  │  • Final Synthesis Agent                           │  │
│  └──────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### Data Flow

1. User submits URL/text/image
2. Frontend validates input and triggers analysis
3. Firebase handles authentication and data persistence
4. Gemini API processes content through specialized agents
5. Results stored in Firestore
6. UI updates with real-time progress and final report

## 🚀 Getting Started

### Prerequisites

- **Node.js** 18.0.0 or higher
- **npm** or **yarn** package manager
- **Firebase account** ([Sign up here](https://firebase.google.com))
- **Google Gemini API key** ([Get it here](https://makersuite.google.com/app/apikey))

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd Trustle
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Create a `.env` file in the root directory:
   ```env
   # Firebase Configuration
   VITE_FIREBASE_API_KEY=your-firebase-api-key
   VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project-id
   VITE_FIREBASE_STORAGE_BUCKET=your-project-id.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your-sender-id
   VITE_FIREBASE_APP_ID=your-app-id
   VITE_FIREBASE_MEASUREMENT_ID=your-measurement-id

   # Gemini API Key
   VITE_GEMINI_API_KEY=your-gemini-api-key
   ```

4. **Firebase Setup**
   
   a. Create a Firebase project at [Firebase Console](https://console.firebase.google.com/)
   
   b. Enable services:
      - **Authentication**: 
        - Enable Email/Password sign-in
        - Enable Anonymous sign-in
        - Enable Google sign-in (see [OAuth Setup Guide](./OAUTH_SETUP.md))
      - **Firestore Database**: Create database in production mode
      - **Hosting**: Will be configured during deployment

   c. Get Firebase configuration:
      - Go to Project Settings > General
      - Scroll to "Your apps" section
      - Click web icon (</>) to add web app
      - Copy configuration values to `.env` file

5. **Deploy Firestore Rules and Indexes**
   ```bash
   firebase login
   firebase deploy --only firestore:rules,firestore:indexes
   ```

## ⚙️ Configuration

### Firebase Configuration

The Firebase configuration is centralized in `firebase.ts` and reads from environment variables. The app gracefully handles missing configuration for local development.

### Gemini API Configuration

The Gemini API client is initialized in `services/geminiService.ts`. API key can be provided via:
1. `VITE_GEMINI_API_KEY` environment variable (recommended)
2. Build-time `process.env.API_KEY`
3. Runtime `window.process.env.API_KEY` (development fallback)

### Theme Configuration

Theme colors and styles are configured in `index.html` via CSS custom properties. The app supports:
- Light theme (default)
- Dark theme (system-aware)
- Custom brand colors

## 💻 Development

### Local Development Server

```bash
npm run dev
```

The app will be available at `http://localhost:5173` (or the next available port).

### Using Firebase Emulators

For local testing without affecting production data:

```bash
npm run firebase:serve
```

This starts:
- Authentication Emulator (port 9099)
- Firestore Emulator (port 8080)
- Emulator UI (port 4000)

Set `VITE_USE_FIREBASE_EMULATORS=true` in your `.env` file to use emulators.

### Build for Production

```bash
npm run build
```

This creates an optimized production build in the `dist` directory.

### Preview Production Build

```bash
npm run preview
```

## 🚢 Deployment

### Deploy to Firebase Hosting

1. **Build the application**
   ```bash
   npm run build
   ```

2. **Deploy**
   ```bash
   npm run deploy
   ```
   
   Or deploy individually:
   ```bash
   # Deploy only hosting
   firebase deploy --only hosting
   
   # Deploy only Firestore rules
   firebase deploy --only firestore:rules
   
   # Deploy everything
   firebase deploy
   ```

### Deployment Configuration

Firebase hosting is configured in `firebase.json`:
- Public directory: `dist`
- Single-page app: Yes
- Cache headers: Optimized for static assets

### Post-Deployment

After deployment, verify:
1. Visit your hosting URL
2. Test authentication (sign up/login)
3. Test a URL analysis
4. Verify data persistence (check Firestore)

## 📁 Project Structure

```
Trustle/
├── components/           # React components
│   ├── icons/           # SVG icon components
│   ├── AgentPipeline.tsx    # Agent progress visualization
│   ├── CommentsSection.tsx  # Comments UI
│   ├── ComparisonReportDisplay.tsx
│   ├── FollowUpChat.tsx     # Chat interface
│   ├── HistorySidebar.tsx   # History panel
│   ├── ReportDisplay.tsx    # Report viewer
│   └── ...
├── contexts/            # React contexts
│   └── ThemeContext.tsx     # Theme management
├── functions/           # Firebase Cloud Functions
│   └── index.js
├── pages/               # Page components
│   ├── AuthPage.tsx         # Authentication page
│   ├── LandingPage.tsx      # Landing page
│   ├── SettingsPage.tsx     # Settings page
│   └── WatchlistPage.tsx    # Watchlist page
├── services/            # Business logic services
│   ├── cloudDB.ts          # Cloud database operations
│   ├── db.ts               # Database service
│   ├── geminiService.ts    # Gemini API integration
│   ├── historyService.ts   # History management
│   ├── ipfsService.ts      # IPFS integration (future)
│   ├── vertexAIService.ts  # Vertex AI (future)
│   └── web3Service.ts      # Web3 integration (future)
├── constants.ts         # Application constants
├── firebase.ts          # Firebase initialization
├── Main.tsx            # Main application component
├── App.tsx             # Core application logic
├── types.ts            # TypeScript type definitions
├── utils.ts            # Utility functions
├── firebase.json       # Firebase configuration
├── firestore.rules     # Firestore security rules
├── firestore.indexes.json  # Firestore indexes
├── vite.config.ts      # Vite configuration
└── package.json        # Dependencies and scripts
```

## 🔍 Features in Detail

### Multi-Agent Pipeline

Trustle uses a sophisticated multi-agent system where each agent specializes in a specific analysis task:

1. **Content Ingestion Agent**: Extracts and preprocesses content
2. **Prompt Generation Agent**: Creates optimized prompts for analysis
3. **Textual Analysis Agent**: Analyzes text content
4. **Emotion Analysis Agent**: Detects emotional manipulation
5. **Visual Analysis Agent**: Processes images and videos
6. **Source Intelligence Agent**: Evaluates source credibility
7. **Final Synthesis Agent**: Combines results into actionable briefs

### Intelligence Briefs

Each analysis generates a structured intelligence brief containing:
- **Executive Summary**: High-level conclusion
- **Key Findings**: Synthesized insights
- **Identified Risks**: Immediate and cascading effects
- **Opportunities**: Proactive solutions and mitigation strategies
- **Overall Confidence Score**: Assessment reliability rating

### Trust Score Calculation

Source credibility is calculated using weighted factors:
- Fact-checking rating (30 points)
- Author transparency (15 points)
- Editorial policy (10 points)
- Citation by reputable sources (15 points)
- Known bias detection (up to -40 points)

Final score ranges from 0-100, categorized as:
- **High**: 80-100
- **Medium**: 40-79
- **Low**: 0-39

### Comparison Reports

Users can compare multiple reports to identify:
- Similarities and differences
- Evolving trends over time
- Synthesized conclusions across sources

## 🔌 API Integration

### Google Gemini API

Trustle uses Google Gemini 2.5 Flash model with:
- **Google Search Tool**: For content retrieval and fact-checking
- **Structured Output**: JSON schema validation
- **Streaming Responses**: Real-time report generation
- **Error Handling**: Automatic retry with exponential backoff

### Firebase Services

- **Firestore**: 
  - User history collection
  - Global reports collection
  - Comments and ratings
  - Misinformation records

- **Authentication**:
  - Email/password authentication
  - Google OAuth
  - Anonymous authentication
  - Session management

### API Rate Limits

- Gemini API: Handled with retry logic and exponential backoff
- Firestore: Optimized with indexes and batch operations

## 🔒 Security

### Authentication

- Firebase Authentication handles all user authentication
- Secure session management
- OAuth 2.0 for Google sign-in

### Firestore Security Rules

Security rules ensure:
- Users can only access their own history
- Global reports are readable by all authenticated users
- Users can only modify their own comments and ratings
- All operations require authentication

View security rules in `firestore.rules`.

### Environment Variables

Never commit `.env` files to version control. All sensitive data should be:
- Stored in environment variables
- Configured in Firebase Console for production
- Excluded via `.gitignore`

## 🐛 Troubleshooting

### Common Issues

**Firebase not initialized**
- Verify all environment variables are set
- Check Firebase project settings
- Ensure Firestore database is created

**Gemini API errors**
- Verify API key is correct
- Check API quota limits
- Review error logs for specific issues

**Build errors**
- Clear `node_modules` and reinstall: `rm -rf node_modules && npm install`
- Verify Node.js version (18+)
- Check TypeScript compilation errors

**OAuth not working**
- Ensure Google sign-in is enabled in Firebase Console
- Verify OAuth configuration (see [OAUTH_SETUP.md](./OAUTH_SETUP.md))
- Check browser console for errors

**Deployment issues**
- Verify Firebase CLI is installed: `firebase --version`
- Ensure you're logged in: `firebase login`
- Check Firebase project permissions

### Getting Help

1. Check browser console for errors
2. Review Firebase Console logs
3. Verify environment variables
4. Test with Firebase emulators

## 🤝 Contributing

Contributions are welcome! Please follow these guidelines:

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

### Development Guidelines

- Follow TypeScript best practices
- Use meaningful variable and function names
- Add comments for complex logic
- Maintain existing code style
- Write self-documenting code

## 📄 License

This project is private and proprietary.

## 🙏 Acknowledgments

- Google Gemini API for AI capabilities
- Firebase for backend infrastructure
- React and Vite communities
- All open-source contributors

---

**Built with ❤️ using React, TypeScript, Firebase, and Google Gemini AI.**
