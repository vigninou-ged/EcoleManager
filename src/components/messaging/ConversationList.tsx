import { formatDistanceToNow } from "date-fns";
import { fr } from "date-fns/locale";
import { MessageSquare } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Conversation } from "@/api/types/messaging";

const ROLE_COLORS: Record<string, string> = {
  admin: "bg-primary/10 text-primary",
  teacher: "bg-chart-2/10 text-green-700",
  parent: "bg-chart-3/10 text-amber-700",
  director: "bg-chart-4/10 text-purple-700",
  student: "bg-blue-50 text-blue-700",
};

interface Props {
  conversations: Conversation[];
  selectedId?: string;
  onSelect: (id: string) => void;
}

export default function ConversationList({ conversations, selectedId, onSelect }: Props) {
  if (conversations.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-full text-muted-foreground p-8">
        <MessageSquare className="w-10 h-10 mb-3 opacity-40" />
        <p className="text-sm">Aucune conversation</p>
      </div>
    );
  }

  return (
    <div className="divide-y divide-border">
      {conversations.map(conv => (
        <button
          key={conv.id}
          onClick={() => onSelect(conv.id)}
          className={cn(
            "w-full text-left p-4 hover:bg-accent/50 transition-colors",
            selectedId === conv.id && "bg-accent",
          )}
        >
          <div className="flex items-start justify-between gap-2 mb-1">
            <p className="font-semibold text-sm text-foreground truncate flex-1">{conv.subject}</p>
            {conv.unread_count > 0 && (
              <Badge variant="default" className="text-[10px] h-5 min-w-[20px] justify-center">
                {conv.unread_count}
              </Badge>
            )}
          </div>
          <div className="flex gap-1 flex-wrap mb-1.5">
            {conv.participants.slice(0, 3).map(p => (
              <span key={p.user_id} className={cn("text-[10px] px-1.5 py-0.5 rounded-full font-medium", ROLE_COLORS[p.user_role] || "bg-muted text-muted-foreground")}>
                {p.user_name}
              </span>
            ))}
            {conv.participants.length > 3 && (
              <span className="text-[10px] text-muted-foreground">+{conv.participants.length - 3}</span>
            )}
          </div>
          {conv.last_message && (
            <p className="text-xs text-muted-foreground truncate">{conv.last_message.content}</p>
          )}
          <p className="text-[10px] text-muted-foreground mt-1">
            {formatDistanceToNow(new Date(conv.updated_at), { addSuffix: true, locale: fr })}
          </p>
        </button>
      ))}
    </div>
  );
}
