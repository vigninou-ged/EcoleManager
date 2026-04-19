import { useState } from "react";
import { UserCog, Check, X, ChevronDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { toast } from "sonner";
import type { Teacher } from "@/data/mockData";
import { assignmentHistory } from "@/lib/assignmentHistory";

interface TeacherClassAssignmentProps {
  teachers: Teacher[];
  allClasses: string[];
  onAssign: (teacherId: string, classes: string[]) => void;
  changedByRole?: string;
}

export default function TeacherClassAssignment({
  teachers,
  allClasses,
  onAssign,
  changedByRole = "censeur",
}: TeacherClassAssignmentProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<string[]>([]);

  const startEdit = (teacher: Teacher) => {
    setEditingId(teacher.id);
    setDraft([...teacher.classes]);
  };

  const cancel = () => {
    setEditingId(null);
    setDraft([]);
  };

  const save = (teacher: Teacher) => {
    assignmentHistory.log({
      teacherId: teacher.id,
      teacherName: teacher.name,
      previousClasses: teacher.classes,
      newClasses: draft,
      changedBy: changedByRole,
    });
    onAssign(teacher.id, draft);
    toast.success(`Classes de ${teacher.name} mises à jour`);
    setEditingId(null);
    // trigger refresh for history component
    window.dispatchEvent(new Event("storage"));
  };

  const toggleClass = (cls: string) => {
    setDraft((prev) =>
      prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls]
    );
  };

  return (
    <Card className="border-border/50">
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <UserCog className="w-5 h-5 text-primary" />
          Attribution des classes aux professeurs
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2">
        {teachers.map((teacher) => {
          const isEditing = editingId === teacher.id;

          return (
            <Collapsible key={teacher.id}>
              <div className="rounded-lg border border-border/50 overflow-hidden">
                <CollapsibleTrigger asChild>
                  <button className="w-full flex items-center justify-between p-3 hover:bg-accent/50 transition-colors text-left">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="h-9 w-9 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                        <span className="text-sm font-semibold text-primary">
                          {teacher.name.charAt(0)}
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">
                          {teacher.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {teacher.subject} — {teacher.classes.length} classe
                          {teacher.classes.length > 1 ? "s" : ""}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <div className="hidden sm:flex gap-1 flex-wrap justify-end">
                        {teacher.classes.slice(0, 3).map((c) => (
                          <Badge
                            key={c}
                            variant="secondary"
                            className="text-[10px] px-1.5"
                          >
                            {c}
                          </Badge>
                        ))}
                        {teacher.classes.length > 3 && (
                          <Badge variant="outline" className="text-[10px] px-1.5">
                            +{teacher.classes.length - 3}
                          </Badge>
                        )}
                      </div>
                      <ChevronDown className="w-4 h-4 text-muted-foreground transition-transform [[data-state=open]_&]:rotate-180" />
                    </div>
                  </button>
                </CollapsibleTrigger>

                <CollapsibleContent>
                  <div className="px-3 pb-3 pt-1 border-t border-border/30">
                    {!isEditing ? (
                      <div className="space-y-2">
                        <div className="flex flex-wrap gap-1.5">
                          {teacher.classes.map((c) => (
                            <Badge key={c} variant="default" className="text-xs">
                              {c}
                            </Badge>
                          ))}
                          {teacher.classes.length === 0 && (
                            <span className="text-xs text-muted-foreground italic">
                              Aucune classe attribuée
                            </span>
                          )}
                        </div>
                        <Button
                          size="sm"
                          variant="outline"
                          className="mt-2"
                          onClick={() => startEdit(teacher)}
                        >
                          Modifier les classes
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-xs text-muted-foreground">
                          Cochez les classes à attribuer :
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {allClasses.map((cls) => (
                            <label
                              key={cls}
                              className="flex items-center gap-2 p-2 rounded-md border border-border/50 hover:bg-accent/30 cursor-pointer transition-colors text-sm"
                            >
                              <Checkbox
                                checked={draft.includes(cls)}
                                onCheckedChange={() => toggleClass(cls)}
                              />
                              <span className="text-foreground">{cls}</span>
                            </label>
                          ))}
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            onClick={() => save(teacher)}
                          >
                            <Check className="w-3.5 h-3.5 mr-1" />
                            Enregistrer
                          </Button>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={cancel}
                          >
                            <X className="w-3.5 h-3.5 mr-1" />
                            Annuler
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                </CollapsibleContent>
              </div>
            </Collapsible>
          );
        })}
      </CardContent>
    </Card>
  );
}
