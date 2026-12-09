import type {
  AnalysisResponse,
  CyberTip,
  HistoryDetailResponse,
  HistorySummaryItem,
  InputType,
  QuizQuestion,
  QuizQuestionFeedback,
  QuizSubmitResponse,
  QuizTrack,
  ScamArticleDetail,
  ScamArticleSummary,
  ScamCategory,
  ScamScenario,
} from '../types';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') || '';
const CLIENT_TOKEN_KEY = 'sift_client_token';

function getClientToken(): string {
  try {
    let token = window.localStorage.getItem(CLIENT_TOKEN_KEY);
    if (!token) {
      token =
        typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
          ? crypto.randomUUID()
          : `sift-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      window.localStorage.setItem(CLIENT_TOKEN_KEY, token);
    }
    return token;
  } catch {
    return 'sift-ephemeral';
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      'X-Client-Token': getClientToken(),
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (!res.ok) {
    let message = `Request failed with status ${res.status}`;
    try {
      const errData = (await res.json()) as { detail?: string };
      if (errData?.detail) {
        message = errData.detail;
      }
    } catch {
      // keep default status error message
    }
    throw new Error(message);
  }

  return (await res.json()) as T;
}

export const apiClient = {
  analyzeMessage(payload: {
    input_type: InputType;
    content: string;
    sender_claim?: string;
    email_subject?: string;
    email_headers?: string;
    save_to_history: boolean;
  }): Promise<AnalysisResponse> {
    return request<AnalysisResponse>('/api/analyze', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  analyzeUrl(payload: {
    url: string;
    claimed_brand?: string;
    save_to_history: boolean;
  }): Promise<AnalysisResponse> {
    return request<AnalysisResponse>('/api/analyze/url', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  getHistory(riskCategory?: string): Promise<HistorySummaryItem[]> {
    const params = riskCategory ? `?risk_category=${encodeURIComponent(riskCategory)}` : '';
    return request<HistorySummaryItem[]>(`/api/history${params}`);
  },

  getHistoryDetail(id: string): Promise<HistoryDetailResponse> {
    return request<HistoryDetailResponse>(`/api/history/${encodeURIComponent(id)}`);
  },

  deleteHistoryItem(id: string): Promise<{ status: string; id: string }> {
    return request<{ status: string; id: string }>(`/api/history/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  clearHistory(): Promise<{ status: string; deleted_count: number }> {
    return request<{ status: string; deleted_count: number }>('/api/history', {
      method: 'DELETE',
    });
  },

  getScamCategories(): Promise<ScamCategory[]> {
    return request<ScamCategory[]>('/api/scams/categories');
  },

  getScamArticles(category?: string, search?: string): Promise<ScamArticleSummary[]> {
    const params = new URLSearchParams();
    if (category && category !== 'all') params.set('category', category);
    if (search && search.trim()) params.set('search', search.trim());
    const qs = params.toString();
    return request<ScamArticleSummary[]>(`/api/scams${qs ? `?${qs}` : ''}`);
  },

  getScamArticleDetail(slug: string): Promise<ScamArticleDetail> {
    return request<ScamArticleDetail>(`/api/scams/${encodeURIComponent(slug)}`);
  },

  getQuizTracks(): Promise<QuizTrack[]> {
    return request<QuizTrack[]>('/api/quiz/tracks');
  },

  getQuizQuestions(track?: string, questionType?: string): Promise<QuizQuestion[]> {
    const params = new URLSearchParams();
    if (track && track !== 'all') params.set('track', track);
    if (questionType && questionType !== 'all') params.set('question_type', questionType);
    const qs = params.toString();
    return request<QuizQuestion[]>(`/api/quiz/questions${qs ? `?${qs}` : ''}`);
  },

  checkQuizQuestion(questionId: string, selectedOptionIndex: number): Promise<QuizQuestionFeedback> {
    return request<QuizQuestionFeedback>('/api/quiz/check', {
      method: 'POST',
      body: JSON.stringify({ question_id: questionId, selected_option_index: selectedOptionIndex }),
    });
  },

  submitQuiz(answers: { question_id: string; selected_option_index: number }[], saveAttempt = false): Promise<QuizSubmitResponse> {
    return request<QuizSubmitResponse>('/api/quiz/submit', {
      method: 'POST',
      body: JSON.stringify({ answers, save_attempt: saveAttempt }),
    });
  },

  getCyberTips(category?: string): Promise<CyberTip[]> {
    const qs = category && category !== 'all' ? `?category=${encodeURIComponent(category)}` : '';
    return request<CyberTip[]>(`/api/tips${qs}`);
  },

  getScenarios(): Promise<ScamScenario[]> {
    return request<ScamScenario[]>('/api/scenarios');
  },
};
