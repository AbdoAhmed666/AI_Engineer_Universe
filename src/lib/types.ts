/**
 * Shared type definitions for the portfolio application.
 * These types are used across components
 * to ensure type safety throughout the codebase.
 */

// ─── Site Metadata ───────────────────────────────────────────────────────

export interface SiteConfig {
  name: string;
  /** Job title, used wherever the site states one. */
  role: string;
  title: string;
  description: string;
  url: string;
  author: {
    name: string;
    email: string;
  };
  /** Path or URL of the CV, or null for no button. */
  cv: string | null;
  social: {
    github?: string;
    linkedin?: string;
    twitter?: string;
    email?: string;
  };
}

