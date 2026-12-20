/**
 * @fileoverview Client-side persistence for completed OpenAxes Archive tests.
 *
 * Stores the latest run of each completed test in `localStorage` so the master
 * PDF report on `/results` can include every test the respondent has taken.
 */
import type { CatalogLengthMode } from './types';

export interface ArchivedAxisScore {
  id: string;
  name_en: string;
  name_it: string;
  neg_en: string;
  neg_it: string;
  pos_en: string;
  pos_it: string;
  color: string;
  score: number;
  pct: number;
}

export interface ArchivedTestResult {
  testId: string;
  title_en: string;
  title_it: string;
  mode: CatalogLengthMode;
  accent: string;
  completedAt: string;
  questionCount: number;
  topArchetype: {
    title_en: string;
    title_it: string;
    summary_en: string;
    summary_it: string;
    fitPct: number;
  };
  axes: ArchivedAxisScore[];
}

const STORAGE_KEY = 'openaxes_archive_results_v1';
const MAX_SAVED = 20;

export function loadArchiveTestResults(): ArchivedTestResult[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ArchivedTestResult[]) : [];
  } catch {
    return [];
  }
}

export function saveArchiveTestResult(entry: ArchivedTestResult): void {
  if (typeof window === 'undefined') return;
  try {
    const existing = loadArchiveTestResults().filter((r) => r.testId !== entry.testId);
    const next = [entry, ...existing].slice(0, MAX_SAVED);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota or privacy-mode errors gracefully
  }
}

export function clearArchiveTestResults(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore errors
  }
}
