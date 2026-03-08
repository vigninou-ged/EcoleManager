import apiClient from "./client";
import type { EvaluationDocument, CreateEvaluationDocumentRequest, PaginatedResponse } from "./types";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

// Mock storage
let localDocs: EvaluationDocument[] = [
  {
    id: "doc1",
    evaluation_id: "ev2",
    file_name: "Devoir_Maths_T1_6A.pdf",
    file_url: "#",
    file_type: "epreuve",
    uploaded_by: "M. Leclerc",
    uploaded_at: "2025-10-21T10:00:00Z",
  },
  {
    id: "doc2",
    evaluation_id: "ev2",
    file_name: "Correction_Maths_T1_6A.pdf",
    file_url: "#",
    file_type: "correction",
    uploaded_by: "M. Leclerc",
    uploaded_at: "2025-10-25T10:00:00Z",
  },
  {
    id: "doc3",
    evaluation_id: "ev5",
    file_name: "Devoir_Francais_T1.pdf",
    file_url: "#",
    file_type: "epreuve",
    uploaded_by: "Mme Dubois",
    uploaded_at: "2025-10-23T10:00:00Z",
  },
];

export const evaluationDocsApi = {
  async getByEvaluation(evaluationId: string): Promise<EvaluationDocument[]> {
    if (USE_MOCK) {
      return localDocs.filter(d => d.evaluation_id === evaluationId);
    }
    const response = await apiClient.get<PaginatedResponse<EvaluationDocument>>("/evaluation-docs/", { evaluation_id: evaluationId });
    return response.results ?? (response as unknown as EvaluationDocument[]);
  },

  async getAll(): Promise<EvaluationDocument[]> {
    if (USE_MOCK) return localDocs;
    const response = await apiClient.get<PaginatedResponse<EvaluationDocument>>("/evaluation-docs/");
    return response.results ?? (response as unknown as EvaluationDocument[]);
  },

  async upload(data: CreateEvaluationDocumentRequest): Promise<EvaluationDocument> {
    if (USE_MOCK) {
      const newDoc: EvaluationDocument = {
        id: `doc_${Date.now()}`,
        ...data,
        uploaded_by: "Enseignant",
        uploaded_at: new Date().toISOString(),
      };
      localDocs.push(newDoc);
      return newDoc;
    }
    // Backend expects evaluation (FK), doc_type; serializer maps from evaluation_id, file_type
    return apiClient.post<EvaluationDocument>("/evaluation-docs/", data);
  },

  async delete(id: string): Promise<void> {
    if (USE_MOCK) {
      localDocs = localDocs.filter(d => d.id !== id);
      return;
    }
    return apiClient.delete(`/evaluation-docs/${id}/`);
  },
};
