/**
 * Types for the internal messaging system (Module 15).
 */
import type { UserRole } from "@/api/types";

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  sender_role: UserRole;
  content: string;
  read: boolean;
  created_at: string;
}

export interface Conversation {
  id: string;
  participants: ConversationParticipant[];
  subject: string;
  last_message?: Message;
  unread_count: number;
  created_at: string;
  updated_at: string;
}

export interface ConversationParticipant {
  user_id: string;
  user_name: string;
  user_role: UserRole;
}

export interface CreateConversationRequest {
  participant_ids: string[];
  subject: string;
  initial_message: string;
}

export interface SendMessageRequest {
  conversation_id: string;
  content: string;
}
