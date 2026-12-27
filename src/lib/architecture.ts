/**
 * Project architecture.
 *
 * What each project is actually made of, layer by layer. This is the data the
 * 3D harbour is generated from: a building has one storey per layer the
 * project documents, and a storey has one lit bay per module in it. No
 * project is scored against another — the geometry *is* the architecture.
 *
 * Content rule, enforceable by reading this file: every module carries the
 * `source` line it came from in `src/lib/projects.ts`. If a layer
 * cannot be traced to something the project already claims, it does not
 * exist here — and when the claims grow, the building grows with them.
 *
 * @example
 * import { architectures } from "@/lib/architecture";
 *
 * architectures["ai-interview-agent"].layers.length; // floors in the building
 */

import type { ProjectId } from "./projects";
import type { PipelineStage } from "./pipeline";

/**
 * The kind of work a layer does. Drives how its floor is drawn: the data
 * layer is a plinth, the interface an open frame, the AI layer the one that
 * carries the accent.
 */
export type LayerKind =
  | "data"
  | "ai"
  | "service"
  | "interface"
  | "deployment";

/** The overall shape a project's architecture takes. */
export type BuildingForm =
  /** Many thin layers stacked: a full-stack product. */
  | "tower"
  /** Fewer, wider layers with the mass in processing: a facility. */
  | "facility"
  /** Low and horizontal, with outboard connections: a control structure. */
  | "control"
  /** Client landmark, stepping in as it rises, with a lantern on top. */
  | "lighthouse"
  /** Client landmark, broad and low, carrying a signal mast. */
  | "station";

/** One discrete part of a layer. */
export interface ArchitectureModule {
  /** Short display label. */
  readonly label: string;
  /** The capability line in `projects.ts` this came from. */
  readonly source: string;
}

/** One architectural layer of a project. */
export interface ArchitectureLayer {
  readonly id: string;
  /** Short display label, e.g. `"Service"`. */
  readonly label: string;
  readonly kind: LayerKind;
  /** The parts of this layer. One lit bay each. */
  readonly modules: readonly ArchitectureModule[];
  /** Pipeline stages this layer implements, if any. */
  readonly stages: readonly PipelineStage["id"][];
}

/** A project's architecture, ordered ground upward. */
export interface ProjectArchitecture {
  readonly id: ProjectId;
  readonly form: BuildingForm;
  /** Ordered bottom to top, the way the building is stacked. */
  readonly layers: readonly ArchitectureLayer[];
}

/**
 * The featured projects, derived only from what they already document.
 *
 * Two of them are systems a business pays for, and those two get the forms a
 * harbour is known by. The sales assistant is the lighthouse: it is the
 * largest deployment, and its job is to show people where to go. The shop
 * assistant is the station with the mast, because what it does all day is
 * send messages.
 *
 * Forms are not chosen for variety, and two of them have changed as the
 * projects were read more carefully rather than to make the skyline more
 * interesting.
 *
 * The interview agent documents four distinct stacked layers — data, AI,
 * service, interface — so it is a tower. The knowledge assistant names its
 * own layers, "Modular RAG architecture: retrieval, generation, application
 * layers", and concentrates its mass in processing, so it is a facility.
 *
 * The gesture system was a control structure here for as long as this file
 * described it as a model with sensors attached. Its repositories document
 * five stacked layers — an ESP8266 bridge, a cleaned 300k-sample dataset, two
 * model families, a WebSocket service with a realtime database, and a React
 * client — which is a full stack and therefore a tower.
 */
export const architectures: Record<ProjectId, ProjectArchitecture> = {
  "ai-sales-assistant": {
    id: "ai-sales-assistant",
    form: "lighthouse",
    layers: [
      {
        id: "knowledge",
        label: "Knowledge",
        kind: "data",
        stages: [],
        modules: [
          {
            label: "Company files",
            source:
              "Drafts customer replies from the client's own files and a ~1,000-page catalog",
          },
          {
            label: "~1,000-page catalog",
            source:
              "Drafts customer replies from the client's own files and a ~1,000-page catalog",
          },
        ],
      },
      {
        id: "ai",
        label: "Drafting",
        kind: "ai",
        stages: [],
        modules: [
          {
            label: "Reply drafting",
            source:
              "Drafts customer replies from the client's own files and a ~1,000-page catalog",
          },
          {
            label: "Source check",
            source: "Flags every unsourced figure for human review",
          },
          {
            label: "Cost cap",
            source: "Capped cost at 10-13 US cents per drafted reply",
          },
        ],
      },
      {
        id: "evaluation",
        label: "Evaluation",
        kind: "service",
        stages: [],
        modules: [
          {
            label: "~1,400 automated tests",
            source: "~1,400 automated tests and a 30-question evaluation set",
          },
          {
            label: "30-question set",
            source: "~1,400 automated tests and a 30-question evaluation set",
          },
        ],
      },
      {
        id: "releases",
        label: "Releases",
        kind: "deployment",
        stages: [],
        modules: [
          {
            label: "6 releases",
            source: "6 releases shipped, with daily backups",
          },
          {
            label: "Daily backups",
            source: "6 releases shipped, with daily backups",
          },
          {
            label: "3-stage rollout",
            source:
              "Phase 1 rolled out in 3 stages: locked, a 1-week trial beside the sales team, then go-live on written approval",
          },
        ],
      },
      {
        id: "review",
        label: "Human review",
        kind: "interface",
        stages: [],
        modules: [
          {
            label: "Drafts first",
            source: "Every reply starts as a draft: a person reads it, then decides",
          },
          {
            label: "Written approval",
            source:
              "Phase 1 rolled out in 3 stages: locked, a 1-week trial beside the sales team, then go-live on written approval",
          },
        ],
      },
    ],
  },

  "shop-assistant": {
    id: "shop-assistant",
    form: "station",
    layers: [
      {
        id: "data",
        label: "Shop data",
        kind: "data",
        stages: [],
        modules: [
          {
            label: "SQL Server 2008",
            source:
              "Syncs a legacy SQL Server 2008 database every 30 minutes, read-only, at 0 EGP per month hosting",
          },
          {
            label: "30-minute sync",
            source:
              "Syncs a legacy SQL Server 2008 database every 30 minutes, read-only, at 0 EGP per month hosting",
          },
        ],
      },
      {
        id: "ai",
        label: "Forecasting",
        kind: "ai",
        stages: [],
        modules: [
          {
            label: "Demand model",
            source:
              "Demand forecasts benchmarked on 68 weeks of sales across ~1,100 items, re-run daily so the most accurate method is the one in use",
          },
          {
            label: "Daily benchmark",
            source:
              "Demand forecasts benchmarked on 68 weeks of sales across ~1,100 items, re-run daily so the most accurate method is the one in use",
          },
        ],
      },
      {
        id: "service",
        label: "Decisions",
        kind: "service",
        stages: [],
        modules: [
          {
            label: "Stock and price alerts",
            source: "Alerts for 4 stock and pricing problems, sent without being asked",
          },
          {
            label: "Trader ratings",
            source:
              "Rates each trader by explainable rules, with the numbers behind the verdict",
          },
          {
            label: "Arabic fuzzy search",
            source: "Arabic fuzzy search that forgives misspellings and partial names",
          },
        ],
      },
      {
        id: "interface",
        label: "Telegram",
        kind: "interface",
        stages: [],
        modules: [
          {
            label: "Questions in Arabic",
            source:
              "Answers questions on stock, prices and traders in plain Egyptian Arabic, on Telegram",
          },
          {
            label: "Reports on their own",
            source: "Alerts for 4 stock and pricing problems, sent without being asked",
          },
        ],
      },
    ],
  },

  "ai-interview-agent": {
    id: "ai-interview-agent",
    form: "tower",
    layers: [
      {
        id: "data",
        label: "Data",
        kind: "data",
        stages: ["index"],
        modules: [
          {
            label: "PostgreSQL",
            source: "FastAPI backend + Next.js frontend, PostgreSQL persistence",
          },
          {
            label: "FAISS index",
            source: "RAG pipeline with FAISS for context-aware personalization",
          },
        ],
      },
      {
        id: "ai",
        label: "AI",
        kind: "ai",
        stages: ["retrieval", "context", "generation", "evaluation"],
        modules: [
          {
            label: "Question generation",
            source: "Role-specific adaptive interview questions via LLMs",
          },
          {
            label: "Evaluation pipeline",
            source:
              "LLM evaluation pipeline: scoring, feedback, knowledge-gap detection",
          },
          {
            label: "RAG personalization",
            source: "RAG pipeline with FAISS for context-aware personalization",
          },
        ],
      },
      {
        id: "service",
        label: "Service",
        kind: "service",
        stages: ["service"],
        modules: [
          {
            label: "FastAPI",
            source: "FastAPI backend + Next.js frontend, PostgreSQL persistence",
          },
          {
            label: "JWT auth",
            source: "JWT authentication, session management, interview history",
          },
          {
            label: "Sessions",
            source: "JWT authentication, session management, interview history",
          },
          {
            label: "History",
            source: "JWT authentication, session management, interview history",
          },
        ],
      },
      {
        id: "interface",
        label: "Interface",
        kind: "interface",
        stages: ["application"],
        modules: [
          {
            label: "Next.js client",
            source: "FastAPI backend + Next.js frontend, PostgreSQL persistence",
          },
          {
            label: "Analytics dashboard",
            source: "Analytics dashboard and PDF report generation",
          },
          {
            label: "PDF reports",
            source: "Analytics dashboard and PDF report generation",
          },
        ],
      },
    ],
  },

  "ai-internal-knowledge-assistant": {
    id: "ai-internal-knowledge-assistant",
    form: "facility",
    layers: [
      {
        id: "data",
        label: "Corpus",
        kind: "data",
        stages: ["knowledge", "embeddings", "index"],
        modules: [
          {
            label: "Knowledge base",
            source:
              "Internal knowledge assistant using RAG, embeddings, and FAISS retrieval",
          },
          {
            label: "FAISS index",
            source:
              "FAISS vector retrieval with embedding-based semantic search",
          },
        ],
      },
      {
        id: "ai",
        label: "Processing",
        kind: "ai",
        stages: ["retrieval", "context", "generation"],
        modules: [
          {
            label: "Retrieval layer",
            source:
              "Modular RAG architecture: retrieval, generation, application layers",
          },
          {
            label: "Generation layer",
            source:
              "Modular RAG architecture: retrieval, generation, application layers",
          },
          {
            label: "Tool calling",
            source: "Tool-calling architecture with modular LLM orchestration",
          },
          {
            label: "INT8 quantization",
            source: "INT8 quantization: 58.9% model size reduction",
          },
        ],
      },
      {
        id: "service",
        label: "Service",
        kind: "service",
        stages: ["service"],
        modules: [
          { label: "FastAPI REST", source: "FastAPI REST and streaming endpoints" },
          { label: "Streaming", source: "FastAPI REST and streaming endpoints" },
        ],
      },
      {
        id: "interface",
        label: "Application",
        kind: "interface",
        stages: ["application"],
        modules: [
          {
            label: "Application layer",
            source:
              "Modular RAG architecture: retrieval, generation, application layers",
          },
        ],
      },
    ],
  },

  "gesture-smart-home": {
    id: "gesture-smart-home",
    form: "tower",
    layers: [
      {
        id: "sensors",
        label: "Sensors",
        kind: "data",
        stages: [],
        modules: [
          {
            label: "ESP8266 bridge",
            source:
              "ESP8266 bridge streaming six-axis IMU data over WebSocket, with IP registration and auto-reconnect",
          },
          {
            label: "IMU stream",
            source: "95–98% validation accuracy with BiLSTM + IMU sensors",
          },
        ],
      },
      {
        id: "data",
        label: "Data",
        kind: "data",
        stages: [],
        modules: [
          {
            label: "300k motion samples",
            source:
              "300,000-row motion dataset after augmentation: median-filter cleaning, standard-scaler normalization, feature extraction",
          },
          {
            label: "Cleaning",
            source:
              "300,000-row motion dataset after augmentation: median-filter cleaning, standard-scaler normalization, feature extraction",
          },
          {
            label: "Normalization",
            source:
              "300,000-row motion dataset after augmentation: median-filter cleaning, standard-scaler normalization, feature extraction",
          },
          {
            label: "Feature extraction",
            source:
              "300,000-row motion dataset after augmentation: median-filter cleaning, standard-scaler normalization, feature extraction",
          },
        ],
      },
      {
        id: "ai",
        label: "Model",
        kind: "ai",
        stages: [],
        modules: [
          {
            label: "BiLSTM",
            source: "95–98% validation accuracy with BiLSTM + IMU sensors",
          },
          {
            label: "Random Forest",
            source:
              "Two model families for fixed and animated gestures: Keras LSTM and Random Forest, with their own encoders and scalers",
          },
          {
            label: "Encoders and scalers",
            source:
              "Two model families for fixed and animated gestures: Keras LSTM and Random Forest, with their own encoders and scalers",
          },
          {
            label: "First approach, 81%",
            source: "Replaced the first approach, DTW with an RCE network, which reached about 81%",
          },
        ],
      },
      {
        id: "service",
        label: "Service",
        kind: "service",
        stages: [],
        modules: [
          {
            label: "WebSocket inference",
            source:
              "WebSocket inference service with Firebase Realtime Database and prediction logging",
          },
          {
            label: "Firebase realtime DB",
            source:
              "WebSocket inference service with Firebase Realtime Database and prediction logging",
          },
          {
            label: "Prediction log",
            source:
              "WebSocket inference service with Firebase Realtime Database and prediction logging",
          },
          {
            label: "Home control",
            source: "Real-time smart-home control for accessibility use cases",
          },
        ],
      },
      {
        id: "interface",
        label: "Client",
        kind: "interface",
        stages: [],
        modules: [
          {
            label: "React client",
            source: "React client showing live prediction and confidence",
          },
          {
            label: "Live confidence",
            source: "React client showing live prediction and confidence",
          },
        ],
      },
    ],
  },
};

/**
 * Deployment targets for a project, named in its panel. A project whose
 * hosting is not documented on the page says nothing rather than guessing.
 */
export const deployments: Record<ProjectId, readonly string[]> = {
  "ai-sales-assistant": [],
  "shop-assistant": ["PythonAnywhere"],
  "ai-interview-agent": ["Docker"],
  "ai-internal-knowledge-assistant": ["Docker"],
  "gesture-smart-home": ["Docker", "Railway", "Azure"],
};

/** Every project id, in the order the harbour tour visits them. */
export const cityOrder: readonly ProjectId[] = [
  "ai-sales-assistant",
  "shop-assistant",
  "ai-interview-agent",
  "ai-internal-knowledge-assistant",
  "gesture-smart-home",
];
