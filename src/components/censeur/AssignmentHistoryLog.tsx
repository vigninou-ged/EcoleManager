import { useState, useEffect } from "react";
import { History, Plus, Minus, Trash2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { assignmentHistory, type AssignmentLogEntry } from "@/lib/assignmentHistory";

export default function AssignmentHistoryLog() {
  const [logs, setLogs] = useState<AssignmentLogEntry[]>([]);

  const refresh = () => setLogs(assignmentHistory.getAll());

  useEffect(() => {
    refresh();
    // listen for storage changes from other tabs
    const handler = () => refresh();
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, []);

  const handleClear = () => {
    assignmentHistory.clear();
    refresh();
  };

  if (logs.length === 0) {
    return (
      <Card className="border-border/50">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <History className="w-5 h-5 text-primary" />
            Historique des attributions
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground italic">Aucune modification enregistrée pour le moment.</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3 flex flex-row items-center justify-between">
        <CardTitle className="text-base flex items-center gap-2">
          <History className="w-5 h-5 text-primary" />
          Historique des attributions
          <Badge variant="secondary" className="ml-1 text-[10px]">{logs.length}</Badge>
        </CardTitle>
        <Button size="sm" variant="ghost" onClick={handleClear} className="text-muted-foreground hover:text-destructive">
          <Trash2 className="w-3.5 h-3.5 mr-1" />
          Effacer
        </Button>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[300px] pr-3">
          <div className="space-y-3">
            {logs.map((entry) => (
              <div key={entry.id} className="p-3 rounded-lg border border-border/50 bg-accent/30 space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-foreground">{entry.teacherName}</p>
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(entry.timestamp).toLocaleDateString("fr-FR", {
                      day: "2-digit", month: "short", year: "numeric",
                      hour: "2-digit", minute: "2-digit",
                    })}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {entry.addedClasses.map((c) => (
                    <Badge key={`+${c}`} variant="default" className="text-[10px] gap-0.5">
                      <Plus className="w-2.5 h-2.5" /> {c}
                    </Badge>
                  ))}
                  {entry.removedClasses.map((c) => (
                    <Badge key={`-${c}`} variant="destructive" className="text-[10px] gap-0.5">
                      <Minus className="w-2.5 h-2.5" /> {c}
                    </Badge>
                  ))}
                </div>
                <p className="text-[10px] text-muted-foreground">Par : {entry.changedBy}</p>
              </div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
