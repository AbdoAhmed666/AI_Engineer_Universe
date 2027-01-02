/**
 * Project identifiers.
 *
 * A stable, typed handle for each piece of work on the site, so that other
 * modules — `@/lib/pipeline`, the 3D harbour — can reference a project
 * without repeating its display name. `Projects.tsx` owns the full
 * content of each entry; this module owns only the id and the name, which
 * is the part other modules need.
 *
 * The full content of each project lives here too, as {@link projectDetails}.
 * It moved out of `Projects.tsx` when a second reader appeared: the section
 * renders it, and `@/lib/corpus` turns it into the documents the ask box
 * searches. A claim the site makes and a claim it can answer questions
 * about have to be the same claim, which means one copy of it.
 *
 * @example
 * import { projectNames, type ProjectId } from "@/lib/projects";
 *
 * const label = projectNames["ai-interview-agent"];
 */

/** Stable id for a project featured on the site. */
export type ProjectId =
  | "ai-sales-assistant"
  | "shop-assistant"
  | "ai-interview-agent"
  | "ai-internal-knowledge-assistant"
  | "gesture-smart-home";

/** Display name for each {@link ProjectId}, as shown in the Projects section. */
export const projectNames: Record<ProjectId, string> = {
  "ai-sales-assistant": "AI Sales Assistant",
  "shop-assistant": "Shop Assistant",
  "ai-interview-agent": "AI Interview Agent",
  "ai-internal-knowledge-assistant": "AI Internal Knowledge Assistant",
  "gesture-smart-home": "Real-Time Gesture Smart Home",
};

/** Short forms, for places a full name does not fit: map labels, tabs. */
export const projectShortNames: Record<ProjectId, string> = {
  "ai-sales-assistant": "Sales Assistant",
  "shop-assistant": "Shop Assistant",
  "ai-interview-agent": "Interview Agent",
  "ai-internal-knowledge-assistant": "Knowledge Assistant",
  "gesture-smart-home": "Gesture Smart Home",
};

/**
 * Who the work was for.
 *
 * `client` is a system a business pays for and uses; `project` is
 * everything else. It decides the order on the page and which buildings are
 * landmarks in the 3D harbour, so it has to stay a statement of fact.
 */
export type ProjectKind = "client" | "project";

/** One number worth reading before anything else. */
export interface ProjectMetric {
  readonly value: string;
  readonly label: string;
}

/** Somewhere a reader can go to check a claim. */
export interface ProjectLink {
  readonly label: string;
  readonly href: string;
}

/**
 * A real picture or clip of the thing running.
 *
 * Files live in `public/work/`. To add one: put the file there and add an
 * entry to the project's `media`. Nothing is shown for a project without
 * any, so a missing clip never leaves a hole on the page.
 */
export type ProjectMedia =
  | {
      readonly kind: "image";
      /** Path under `public/`, starting with a slash. */
      readonly src: string;
      readonly width: number;
      readonly height: number;
      readonly alt: string;
      readonly caption: string;
    }
  | {
      readonly kind: "video";
      readonly src: string;
      /** Still shown until someone presses play. */
      readonly poster: string;
      readonly width: number;
      readonly height: number;
      /** What the clip shows, for anyone who cannot watch it. */
      readonly alt: string;
      readonly caption: string;
    };

/** One project, as the site documents it. */
export interface ProjectDetail {
  readonly id: ProjectId;
  readonly kind: ProjectKind;
  /** Short positioning line, e.g. `"RAG · LLM Infrastructure"`. */
  readonly tag: string;
  /** Who it is for and since when. Client work only, and never by name. */
  readonly client?: string;
  /** One sentence, for the places a paragraph is too long. */
  readonly summary: string;
  /** One paragraph on what the project is. */
  readonly description: string;
  readonly metrics: readonly ProjectMetric[];
  /**
   * What the project does, one claim per line. These are the lines every
   * module in `@/lib/architecture` cites as its source, so they are the
   * closest thing this site has to a set of facts.
   */
  readonly capabilities: readonly string[];
  readonly tech: readonly string[];
  readonly links: readonly ProjectLink[];
  /** Why there is no link, when there is none. */
  readonly linkNote?: string;
  readonly media: readonly ProjectMedia[];
}

/** The featured projects, client work first, in the order the section lists them. */
export const projectDetails: readonly ProjectDetail[] = [
  {
    id: "ai-sales-assistant",
    kind: "client",
    tag: "Client work · Forward deployed",
    client: "Healthcare marketing company, Saudi Arabia · since November 2026",
    summary:
      "Drafts replies to customers from the company's own files, with a person approving every one.",
    description:
      "An AI sales assistant for a healthcare marketing company in Saudi Arabia. It reads what a customer asks, drafts the reply from the company's own files and a ~1,000-page catalog, and leaves the decision to a person. Phase 1 rolled out in three stages, with go-live only on the client's written approval.",
    metrics: [
      { value: "~1,400", label: "automated tests" },
      { value: "10–13¢", label: "per drafted reply (US)" },
      { value: "3 stages", label: "from locked to live" },
    ],
    capabilities: [
      "Drafts customer replies from the client's own files and a ~1,000-page catalog",
      "Every reply starts as a draft: a person reads it, then decides",
      "Flags every unsourced figure for human review",
      "Capped cost at 10-13 US cents per drafted reply",
      "Phase 1 rolled out in 3 stages: locked, a 1-week trial beside the sales team, then go-live on written approval",
      "~1,400 automated tests and a 30-question evaluation set",
      "6 releases shipped, with daily backups",
    ],
    tech: ["LLMs", "AI Agents", "LLM Evaluation", "Automated testing", "Human review"],
    links: [],
    linkNote: "Private client system. I can talk through how it works in a call.",
    media: [
      {
        kind: "image",
        src: "/work/sales-assistant-price-question.webp",
        width: 1200,
        height: 1314,
        alt: "The assistant's page, in Arabic: a demo email asking for a price, and the drafted reply marked as needing review",
        caption: "A customer asks for a price. The draft names no amount, and it is marked for review. Demo data, interface in Arabic.",
      },
      {
        kind: "image",
        src: "/work/sales-assistant-draft.webp",
        width: 1200,
        height: 900,
        alt: "The drafted reply up close, in Arabic: the reason it was flagged, the text, and a note asking the manager to read it before it is sent",
        caption: "The draft up close: why it was flagged, the reply, and a note for the reviewer. Demo data.",
      },
    ],
  },
  {
    id: "shop-assistant",
    kind: "client",
    tag: "Client work · Telegram · Forecasting",
    client: "Wholesale auto-parts distributor, Egypt · since September 2026",
    summary:
      "Turns a 2008-era accounting program into answers, alerts and decisions on the owner's phone.",
    description:
      "An Arabic Telegram assistant for a wholesale auto-parts distributor. The owner asks in everyday Egyptian Arabic what is in stock, what to reorder and which traders are worth the credit, and gets the answer with the reason behind it. It only ever reads the shop's database, and keeps answering when the shop's PC is off.",
    metrics: [
      { value: "~1,100", label: "items forecast from 68 weeks of sales" },
      { value: "30 min", label: "between syncs with the shop" },
      { value: "0 EGP", label: "a month for hosting" },
    ],
    capabilities: [
      "Answers questions on stock, prices and traders in plain Egyptian Arabic, on Telegram",
      "Demand forecasts benchmarked on 68 weeks of sales across ~1,100 items, re-run daily so the most accurate method is the one in use",
      "Syncs a legacy SQL Server 2008 database every 30 minutes, read-only, at 0 EGP per month hosting",
      "Alerts for 4 stock and pricing problems, sent without being asked",
      "Arabic fuzzy search that forgives misspellings and partial names",
      "Rates each trader by explainable rules, with the numbers behind the verdict",
      "160 automated tests, including the real export queries against SQL Server in Docker",
    ],
    tech: ["Python", "SQL Server", "SQLite", "Flask", "scikit-learn", "Telegram Bot API", "rapidfuzz", "Docker", "pytest"],
    links: [
      { label: "Case study on GitHub", href: "https://github.com/AbdoAhmed666/car-bot" },
    ],
    linkNote: "The source code is private. Screens show the built-in demo shop, with made-up numbers.",
    media: [
      {
        kind: "video",
        src: "/work/shop-assistant.mp4",
        poster: "/work/shop-assistant-poster.webp",
        width: 540,
        height: 960,
        alt: "A 36-second clip, in Arabic: asking the assistant about a part and about a trader, then the daily report arriving on its own",
        caption: "36 seconds in the demo shop",
      },
      {
        kind: "image",
        src: "/work/shop-assistant-weekly.webp",
        width: 800,
        height: 1616,
        alt: "The weekly report on Telegram, in Arabic: sales, profit, and the three most important things to do",
        caption: "The weekly report opens with three actions",
      },
      {
        kind: "image",
        src: "/work/shop-assistant-trader.webp",
        width: 800,
        height: 1444,
        alt: "A trader's card on Telegram, in Arabic: a verdict, the reasons for it, and the trader's history",
        caption: "A trader: verdict, reasons, history",
      },
    ],
  },
  {
    id: "ai-interview-agent",
    kind: "project",
    tag: "Full-Stack AI Application",
    description:
      "Production-grade AI technical interview platform using LLMs and RAG. Generates role-specific adaptive questions, evaluates answers with structured LLM scoring, and produces personalized feedback with hiring recommendations.",
    capabilities: [
      "Role-specific adaptive interview questions via LLMs",
      "LLM evaluation pipeline: scoring, feedback, knowledge-gap detection",
      "RAG pipeline with FAISS for context-aware personalization",
      "JWT authentication, session management, interview history",
      "Analytics dashboard and PDF report generation",
      "FastAPI backend + Next.js frontend, PostgreSQL persistence",
    ],
    tech: ["FastAPI", "Next.js", "PostgreSQL", "LangChain", "FAISS", "Gemini", "Groq", "Docker", "TypeScript"],
    summary:
      "An interview platform that adapts its questions to the candidate and scores every answer by competency.",
    metrics: [
      { value: "5", label: "questions per interview" },
      { value: "1 to 5", label: "difficulty, set by the last answer" },
      { value: "138", label: "automated tests" },
    ],
    links: [
      { label: "View on GitHub", href: "https://github.com/AbdoAhmed666/AI-Interview-Agent" },
      {
        label: "Demo post",
        href: "https://www.linkedin.com/posts/abdelrhman-ahmed-92a432260_aiengineer-llm-generativeai-activity-7495509567758372864-Bfjz",
      },
    ],
    media: [
      {
        kind: "image",
        src: "/work/interview-agent-interview.webp",
        width: 1600,
        height: 681,
        alt: "The interview screen: progress bar, chosen role, the current question, and the score of each earlier question",
        caption: "An interview in progress, with each answer scored",
      },
      {
        kind: "image",
        src: "/work/interview-agent-dashboard.webp",
        width: 608,
        height: 587,
        alt: "Performance dashboard with average score, best score, score distribution and a trend chart",
        caption: "The performance dashboard",
      },
    ],
  },
  {
    id: "ai-internal-knowledge-assistant",
    kind: "project",
    tag: "RAG · LLM Infrastructure",
    description:
      "Internal knowledge assistant using RAG, embeddings, and FAISS retrieval to generate context-aware responses from a domain knowledge base. Optimized for CPU inference through INT8 quantization — reducing model size by 58.9% (293MB → 120MB).",
    capabilities: [
      "Modular RAG architecture: retrieval, generation, application layers",
      "FAISS vector retrieval with embedding-based semantic search",
      "FastAPI REST and streaming endpoints",
      "INT8 quantization: 58.9% model size reduction",
      "Docker-based deployment with documented latency trade-offs",
      "Tool-calling architecture with modular LLM orchestration",
    ],
    tech: ["Python", "FastAPI", "FAISS", "LangChain", "Docker", "Quantization", "REST API"],
    summary:
      "A knowledge assistant that answers from its own documents, shrunk to run on a CPU.",
    metrics: [
      { value: "58.9%", label: "smaller model after INT8" },
      { value: "120 MB", label: "down from 293 MB" },
    ],
    links: [
      {
        label: "View on GitHub",
        href: "https://github.com/AbdoAhmed666/electro-pi-ai-internal-knowledge-assistant",
      },
    ],
    media: [],
  },
  {
    id: "gesture-smart-home",
    kind: "project",
    tag: "Graduation Project · Deep Learning · IoT",
    description:
      "Real-time gesture recognition system using a Bidirectional LSTM and wearable IMU sensors for accessibility-focused smart-home control. End to end: an ESP8266 in the ring streams six-axis motion over WebSocket, a trained model classifies it, and a live client shows the result. The model reached 95–98% accuracy on validation data, against about 81% for the first approach the team tried.",
    capabilities: [
      "95–98% validation accuracy with BiLSTM + IMU sensors",
      "Replaced the first approach, DTW with an RCE network, which reached about 81%",
      "ESP8266 bridge streaming six-axis IMU data over WebSocket, with IP registration and auto-reconnect",
      "300,000-row motion dataset after augmentation: median-filter cleaning, standard-scaler normalization, feature extraction",
      "Two model families for fixed and animated gestures: Keras LSTM and Random Forest, with their own encoders and scalers",
      "WebSocket inference service with Firebase Realtime Database and prediction logging",
      "React client showing live prediction and confidence",
      "Real-time smart-home control for accessibility use cases",
      "Dockerized, deployed on Railway and Azure via GitHub Actions",
      "Led an 8-member development team through full project lifecycle",
    ],
    tech: ["BiLSTM", "TensorFlow", "Keras", "ESP8266", "WebSocket", "FastAPI", "Firebase", "React", "Docker", "Azure", "Railway", "Python"],
    summary:
      "A wearable that reads hand gestures and turns them into smart-home control, built with a team of eight.",
    metrics: [
      { value: "95–98%", label: "validation accuracy" },
      { value: "81%", label: "accuracy of the first approach" },
      { value: "8", label: "people on the team I led" },
    ],
    links: [
      {
        label: "Gesture code",
        href: "https://github.com/AbdoAhmed666/hand_gesture_project",
      },
      {
        label: "Team repository",
        href: "https://github.com/Leap-Smart-Solutions/Leap-Smart-Control-System",
      },
    ],
    media: [],
  },
];

/** Looks a project up by id. */
export function getProject(id: ProjectId): ProjectDetail {
  const found = projectDetails.find((project) => project.id === id);
  if (!found) throw new Error(`Unknown project: ${id}`);
  return found;
}
