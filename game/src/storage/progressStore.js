/**
 * Persistent diorama best-score and star-rating store using localStorage.
 */

const STORAGE_KEY = 'chrono_vault_progress_v2';

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : { solved: {} };
  } catch (_) {
    return { solved: {} };
  }
}

export function saveCaseProgress(actIdx, caseIdx, score, stars) {
  const prog = loadProgress();
  const key = `${actIdx}-${caseIdx}`;
  const prev = prog.solved[key];
  prog.solved[key] = {
    bestScore: Math.max(prev?.bestScore || 0, score),
    stars: Math.max(prev?.stars || 0, stars),
  };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prog));
  } catch (_) {}
}
