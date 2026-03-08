import { useState, useRef, useEffect } from "react";
import { Send } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import type { Message, Conversation } from "@/api/types/messaging";

const ROLE_BADGES: Record<string, string> = {
  admin: "bg-primary/10 text-primary",
  teacher: "bg-chart-2/10 text-green-700",
  parent: "bg-chart-3/10 text-amber-700",
  director: "bg-chart-4/10 text-purple-700",
  student: "bg-blue-50 text-blue-700",
};

const ROLE_LABELS: Record<string, string> = {
  directeur: "Directeur",
  censeur: "Censeur",
  secretaire: "Secrétaire",
  comptable: "Comptable",
  enseignant: "Enseignant",
  parent: "Parent",
  eleve: "Élève",
  superadmin: "Super Admin",
};

interface Props {
  conversation: Conversation;
  messages: Message[];
  onSend: (content: string) => void;
  isSending?: boolean;
}

export default function MessageThread({ conversation, messages, onSend, isSending }: Props) {
  const [content, setContent] = useState("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!content.trim()) return;
    onSend(content.trim());
    setContent("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="p-4 border-b border-border bg-card">
        <h3 className="font-semibold text-foreground">{conversation.subject}</h3>
        <div className="flex gap-1 mt-1 flex-wrap">
          {conversation.participants.map(p => (
            <span key={p.user_id} className={cn("text-[10px] px-1.5 py-0.5 rounded-full font-medium", ROLE_BADGES[p.user_role])}>
              {p.user_name} · {ROLE_LABELS[p.user_role] || p.user_role}
            </span>
          ))}
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-background">
        {messages.map(msg => {
          const isMe = msg.sender_id === "admin1"; // In real app, use auth context
          return (
            <div key={msg.id} className={cn("flex", isMe ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[75%] rounded-xl p-3 space-y-1", isMe ? "bg-primary text-primary-foreground" : "bg-card border border-border")}>
                {!isMe && (
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-semibold text-xs">{msg.sender_name}</span>
                    <span className={cn("text-[9px] px-1 py-0.5 rounded-full", ROLE_BADGES[msg.sender_role])}>
                      {ROLE_LABELS[msg.sender_role] || msg.sender_role}
                    </span>
                  </div>
                )}
                <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                <p className={cn("text-[10px]", isMe ? "text-primary-foreground/60" : "text-muted-foreground")}>
                  {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true, locale: fr })}
                </p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="p-4 border-t border-border bg-card flex gap-2">
        <Textarea
          value={content}
          onChange={e => setContent(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Écrivez votre message..."
          className="min-h-[44px] max-h-32 resize-none flex-1"
          rows={1}
        />
        <Button type="submit" size="icon" disabled={!content.trim() || isSending}>
          <Send className="w-4 h-4" />
        </Button>
      </form>
    </div>
  );
}
