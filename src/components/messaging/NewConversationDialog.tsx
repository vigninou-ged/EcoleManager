import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import type { ConversationParticipant } from "@/api/types/messaging";

const ROLE_COLORS: Record<string, string> = {
  admin: "text-primary",
  teacher: "text-green-700",
  parent: "text-amber-700",
  director: "text-purple-700",
  student: "text-blue-700",
};

interface Props {
  contacts: ConversationParticipant[];
  onSubmit: (participantIds: string[], subject: string, message: string) => void;
  isPending?: boolean;
}

export default function NewConversationDialog({ contacts, onSubmit, isPending }: Props) {
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  const toggle = (id: string) =>
    setSelected(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);

  const handleSubmit = () => {
    if (!selected.length || !subject.trim() || !message.trim()) return;
    onSubmit(selected, subject.trim(), message.trim());
    setOpen(false);
    setSelected([]);
    setSubject("");
    setMessage("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Plus className="w-4 h-4 mr-2" />Nouvelle conversation</Button>
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader><DialogTitle>Nouvelle conversation</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Objet</Label>
            <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Sujet de la conversation" />
          </div>
          <div>
            <Label>Destinataires</Label>
            <div className="mt-2 max-h-40 overflow-y-auto space-y-1 border border-border rounded-lg p-2">
              {contacts.map(c => (
                <label key={c.user_id} className="flex items-center gap-2 p-1.5 rounded-md hover:bg-accent cursor-pointer">
                  <Checkbox checked={selected.includes(c.user_id)} onCheckedChange={() => toggle(c.user_id)} />
                  <span className="text-sm text-foreground">{c.user_name}</span>
                  <span className={cn("text-[10px] ml-auto font-medium", ROLE_COLORS[c.user_role])}>{c.user_role}</span>
                </label>
              ))}
            </div>
          </div>
          <div>
            <Label>Message</Label>
            <Textarea value={message} onChange={e => setMessage(e.target.value)} placeholder="Votre message..." rows={3} />
          </div>
          <Button onClick={handleSubmit} className="w-full" disabled={isPending || !selected.length || !subject || !message}>
            Envoyer
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
