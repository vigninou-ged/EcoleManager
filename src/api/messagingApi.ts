import type { Conversation, Message, CreateConversationRequest, SendMessageRequest } from "./types/messaging";
import type { UserRole } from "./types";
import apiClient from "./client";

const USE_MOCK = !import.meta.env.VITE_API_BASE_URL;

// ─── Mock Data ───────────────────────────────────────────
const mockParticipants = {
  admin1: { user_id: "admin1", user_name: "Directeur Koné", user_role: "admin" as UserRole },
  t1: { user_id: "t1", user_name: "M. Leclerc", user_role: "teacher" as UserRole },
  t2: { user_id: "t2", user_name: "Mme Dubois", user_role: "teacher" as UserRole },
  t3: { user_id: "t3", user_name: "M. Petit", user_role: "teacher" as UserRole },
  p1: { user_id: "p1", user_name: "Fatou Diallo", user_role: "parent" as UserRole },
  p2: { user_id: "p2", user_name: "Ibrahim Traoré", user_role: "parent" as UserRole },
  dir1: { user_id: "dir1", user_name: "M. le Directeur", user_role: "director" as UserRole },
};

let mockMessages: Message[] = [
  { id: "msg1", conversation_id: "conv1", sender_id: "t1", sender_name: "M. Leclerc", sender_role: "teacher", content: "Bonjour, je souhaite discuter des résultats du trimestre 1 pour la 6ème A.", read: true, created_at: "2026-03-01T09:00:00Z" },
  { id: "msg2", conversation_id: "conv1", sender_id: "admin1", sender_name: "Directeur Koné", sender_role: "admin", content: "Bien sûr, les résultats sont globalement satisfaisants. Avez-vous des cas particuliers à signaler ?", read: true, created_at: "2026-03-01T09:15:00Z" },
  { id: "msg3", conversation_id: "conv1", sender_id: "t1", sender_name: "M. Leclerc", sender_role: "teacher", content: "Oui, Moussa Traoré a des difficultés en mathématiques. Je propose un soutien renforcé.", read: false, created_at: "2026-03-01T10:00:00Z" },
  { id: "msg4", conversation_id: "conv2", sender_id: "p1", sender_name: "Fatou Diallo", sender_role: "parent", content: "Bonjour, je voudrais savoir comment se passe le trimestre pour Aminata.", read: true, created_at: "2026-03-02T14:00:00Z" },
  { id: "msg5", conversation_id: "conv2", sender_id: "t2", sender_name: "Mme Dubois", sender_role: "teacher", content: "Aminata progresse bien en français ! Elle est très assidue.", read: false, created_at: "2026-03-02T14:30:00Z" },
  { id: "msg6", conversation_id: "conv3", sender_id: "dir1", sender_name: "M. le Directeur", sender_role: "director", content: "Rappel : la réunion pédagogique est prévue vendredi à 14h.", read: false, created_at: "2026-03-05T08:00:00Z" },
  { id: "msg7", conversation_id: "conv3", sender_id: "t1", sender_name: "M. Leclerc", sender_role: "teacher", content: "Bien noté, je serai présent.", read: true, created_at: "2026-03-05T08:30:00Z" },
  { id: "msg8", conversation_id: "conv3", sender_id: "t3", sender_name: "M. Petit", sender_role: "teacher", content: "Idem, je confirme ma présence.", read: true, created_at: "2026-03-05T09:00:00Z" },
];

let mockConversations: Conversation[] = [
  {
    id: "conv1", subject: "Résultats T1 - 6ème A",
    participants: [mockParticipants.admin1, mockParticipants.t1],
    last_message: mockMessages[2], unread_count: 1,
    created_at: "2026-03-01T09:00:00Z", updated_at: "2026-03-01T10:00:00Z",
  },
  {
    id: "conv2", subject: "Suivi Aminata Diallo",
    participants: [mockParticipants.p1, mockParticipants.t2],
    last_message: mockMessages[4], unread_count: 1,
    created_at: "2026-03-02T14:00:00Z", updated_at: "2026-03-02T14:30:00Z",
  },
  {
    id: "conv3", subject: "Réunion pédagogique",
    participants: [mockParticipants.dir1, mockParticipants.t1, mockParticipants.t3],
    last_message: mockMessages[7], unread_count: 0,
    created_at: "2026-03-05T08:00:00Z", updated_at: "2026-03-05T09:00:00Z",
  },
];

// All contactable users for "new conversation"
const mockContacts = Object.values(mockParticipants);

export const messagingApi = {
  async getConversations(): Promise<Conversation[]> {
    if (USE_MOCK) return [...mockConversations].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    const res = await apiClient.get<{ results?: Conversation[] }>("/messaging/conversations/");
    return (res as any).results ?? (res as unknown as Conversation[]);
  },

  async getMessages(conversationId: string): Promise<Message[]> {
    if (USE_MOCK) return mockMessages.filter(m => m.conversation_id === conversationId);
    const res = await apiClient.get<{ results?: Message[] }>(`/messaging/conversations/${conversationId}/messages/`);
    return (res as any).results ?? (res as unknown as Message[]);
  },

  async sendMessage(data: SendMessageRequest): Promise<Message> {
    if (USE_MOCK) {
      const msg: Message = {
        id: `msg${Date.now()}`,
        conversation_id: data.conversation_id,
        sender_id: "admin1",
        sender_name: "Directeur Koné",
        sender_role: "admin",
        content: data.content,
        read: true,
        created_at: new Date().toISOString(),
      };
      mockMessages.push(msg);
      const conv = mockConversations.find(c => c.id === data.conversation_id);
      if (conv) { conv.last_message = msg; conv.updated_at = msg.created_at; }
      return msg;
    }
    return apiClient.post<Message>(`/messaging/conversations/${data.conversation_id}/messages/`, { content: data.content });
  },

  async createConversation(data: CreateConversationRequest): Promise<Conversation> {
    if (USE_MOCK) {
      const conv: Conversation = {
        id: `conv${Date.now()}`,
        subject: data.subject,
        participants: data.participant_ids.map(id => mockContacts.find(c => c.user_id === id) ?? { user_id: id, user_name: "Utilisateur", user_role: "teacher" as UserRole }),
        unread_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      const msg: Message = {
        id: `msg${Date.now()}`,
        conversation_id: conv.id,
        sender_id: "admin1",
        sender_name: "Directeur Koné",
        sender_role: "admin",
        content: data.initial_message,
        read: true,
        created_at: new Date().toISOString(),
      };
      mockMessages.push(msg);
      conv.last_message = msg;
      mockConversations.push(conv);
      return conv;
    }
    return apiClient.post<Conversation>("/messaging/conversations/", data);
  },

  async markAsRead(conversationId: string): Promise<void> {
    if (USE_MOCK) {
      mockMessages.filter(m => m.conversation_id === conversationId).forEach(m => m.read = true);
      const conv = mockConversations.find(c => c.id === conversationId);
      if (conv) conv.unread_count = 0;
      return;
    }
    return apiClient.post(`/messaging/conversations/${conversationId}/read/`, {});
  },

  async getContacts(): Promise<typeof mockContacts> {
    if (USE_MOCK) return mockContacts;
    const res = await apiClient.get<any>("/messaging/contacts/");
    return (res as any).results ?? res;
  },
};
