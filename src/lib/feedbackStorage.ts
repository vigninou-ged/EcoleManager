export type FaqFeedbackVote = "helpful" | "notHelpful";

export type FaqFeedbackEntry = {
  helpful: number;
  notHelpful: number;
  userVote?: FaqFeedbackVote;
};

export type FaqFeedbackMap = Record<string, FaqFeedbackEntry>;

const STORAGE_KEY = "ecolemanager_faq_feedback_v1";

function safeParse(json: string | null): unknown {
  if (!json) return null;
  try {
    return JSON.parse(json);
  } catch {
    return null;
  }
}

export function loadFaqFeedback(): FaqFeedbackMap {
  const raw = safeParse(localStorage.getItem(STORAGE_KEY));
  if (!raw || typeof raw !== "object") return {};

  const obj = raw as Record<string, any>;
  const cleaned: FaqFeedbackMap = {};

  for (const [questionId, entry] of Object.entries(obj)) {
    const helpful = typeof entry?.helpful === "number" ? entry.helpful : 0;
    const notHelpful = typeof entry?.notHelpful === "number" ? entry.notHelpful : 0;
    const userVote: FaqFeedbackVote | undefined =
      entry?.userVote === "helpful" || entry?.userVote === "notHelpful" ? entry.userVote : undefined;

    if (helpful !== 0 || notHelpful !== 0 || userVote) {
      cleaned[questionId] = { helpful: Math.max(0, helpful), notHelpful: Math.max(0, notHelpful), userVote };
    }
  }

  return cleaned;
}

export function saveFaqFeedback(map: FaqFeedbackMap) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
}

export function recordFaqFeedback(questionId: string, vote: FaqFeedbackVote): FaqFeedbackMap {
  const current = loadFaqFeedback();
  const existing = current[questionId] ?? { helpful: 0, notHelpful: 0 };
  const alreadyVoted = existing.userVote;

  // If same vote, no-op
  if (alreadyVoted === vote) return current;

  let helpful = existing.helpful;
  let notHelpful = existing.notHelpful;

  // Remove previous vote
  if (alreadyVoted === "helpful") helpful = Math.max(0, helpful - 1);
  if (alreadyVoted === "notHelpful") notHelpful = Math.max(0, notHelpful - 1);

  // Add new vote
  if (vote === "helpful") helpful += 1;
  if (vote === "notHelpful") notHelpful += 1;

  const updated: FaqFeedbackMap = {
    ...current,
    [questionId]: {
      helpful,
      notHelpful,
      userVote: vote,
    },
  };

  saveFaqFeedback(updated);
  return updated;
}

export function resetFaqQuestion(questionId: string): FaqFeedbackMap {
  const current = loadFaqFeedback();
  const updated = { ...current };
  delete updated[questionId];
  saveFaqFeedback(updated);
  return updated;
}

export function resetAllFaqFeedback() {
  localStorage.removeItem(STORAGE_KEY);
}

export function getQuestionSatisfaction(entry?: FaqFeedbackEntry) {
  const helpful = entry?.helpful ?? 0;
  const notHelpful = entry?.notHelpful ?? 0;
  const total = helpful + notHelpful;
  const satisfaction = total > 0 ? Math.round((helpful / total) * 100) : 0;
  return { helpful, notHelpful, total, satisfaction };
}
