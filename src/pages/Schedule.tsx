import { useState, useMemo } from "react";
import { Clock, Plus, Trash2 } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useScheduleByClass, useScheduleByTeacher, useCreateScheduleSlot, useDeleteScheduleSlot, useClassRooms } from "@/hooks/useAcademicApi";
import { useSubjects, useTeachers } from "@/hooks/useApi";
import { DAYS, TIME_SLOTS } from "@/api/types/academic";
import type { ScheduleSlot, CreateScheduleSlotRequest } from "@/api/types/academic";

const DAY_LABELS: Record<string, string> = {
  lundi: "Lundi", mardi: "Mardi", mercredi: "Mercredi",
  jeudi: "Jeudi", vendredi: "Vendredi", samedi: "Samedi",
};

function TimetableGrid({ slots }: { slots: ScheduleSlot[] }) {
  const deleteSlot = useDeleteScheduleSlot();
  const hours = TIME_SLOTS.slice(0, -1); // display rows

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="p-2 border border-border bg-muted text-muted-foreground font-medium text-left w-20">Heure</th>
            {DAYS.map(d => (
              <th key={d} className="p-2 border border-border bg-muted text-muted-foreground font-medium text-center">{DAY_LABELS[d]}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {hours.map(hour => (
            <tr key={hour}>
              <td className="p-2 border border-border text-muted-foreground font-mono text-xs">{hour}-{TIME_SLOTS[TIME_SLOTS.indexOf(hour) + 1]}</td>
              {DAYS.map(day => {
                const slot = slots.find(s => s.day === day && s.start_time === hour);
                return (
                  <td key={day} className="border border-border p-1 min-w-[120px] h-16">
                    {slot ? (
                      <div className="bg-primary/10 rounded-md p-1.5 h-full flex flex-col justify-between group relative">
                        <div>
                          <p className="font-medium text-primary text-xs leading-tight">{slot.subject_name}</p>
                          <p className="text-muted-foreground text-[10px]">{slot.teacher_name}</p>
                        </div>
                        <p className="text-muted-foreground text-[10px]">{slot.room}</p>
                        <button
                          onClick={() => deleteSlot.mutate(slot.id)}
                          className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <Trash2 className="w-3 h-3 text-destructive" />
                        </button>
                      </div>
                    ) : null}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Schedule() {
  const { data: classRooms = [] } = useClassRooms();
  const { data: teachersList = [] } = useTeachers();
  const { data: subjectsList = [] } = useSubjects();

  const [selectedClassId, setSelectedClassId] = useState(classRooms[0]?.id ?? "cl1");
  const [selectedTeacherId, setSelectedTeacherId] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);

  const { data: classSlots = [] } = useScheduleByClass(selectedClassId);
  const { data: teacherSlots = [] } = useScheduleByTeacher(selectedTeacherId);
  const createSlot = useCreateScheduleSlot();

  // Form state
  const [formDay, setFormDay] = useState<string>("lundi");
  const [formStart, setFormStart] = useState("08:00");
  const [formEnd, setFormEnd] = useState("09:00");
  const [formSubject, setFormSubject] = useState("");
  const [formTeacher, setFormTeacher] = useState("");
  const [formRoom, setFormRoom] = useState("");

  const handleCreateSlot = () => {
    if (!formDay || !formStart || !formEnd || !formSubject || !formTeacher || !formRoom) return;
    createSlot.mutate({
      day: formDay as CreateScheduleSlotRequest["day"],
      start_time: formStart,
      end_time: formEnd,
      subject_id: formSubject,
      teacher_id: formTeacher,
      class_id: selectedClassId,
      room: formRoom,
    }, {
      onSuccess: () => { setDialogOpen(false); setFormRoom(""); },
    });
  };

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="page-header">Emploi du temps</h1>
            <p className="page-subtitle">Gestion des créneaux horaires par classe et par enseignant</p>
          </div>
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogTrigger asChild>
              <Button><Plus className="w-4 h-4 mr-2" />Ajouter un créneau</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader><DialogTitle>Nouveau créneau</DialogTitle></DialogHeader>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Jour</Label>
                    <Select value={formDay} onValueChange={setFormDay}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {DAYS.map(d => <SelectItem key={d} value={d}>{DAY_LABELS[d]}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Salle</Label>
                    <Input placeholder="Salle 101" value={formRoom} onChange={e => setFormRoom(e.target.value)} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label>Début</Label>
                    <Select value={formStart} onValueChange={setFormStart}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{TIME_SLOTS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div>
                    <Label>Fin</Label>
                    <Select value={formEnd} onValueChange={setFormEnd}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>{TIME_SLOTS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Matière</Label>
                  <Select value={formSubject} onValueChange={setFormSubject}>
                    <SelectTrigger><SelectValue placeholder="Choisir" /></SelectTrigger>
                    <SelectContent>{subjectsList.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Enseignant</Label>
                  <Select value={formTeacher} onValueChange={setFormTeacher}>
                    <SelectTrigger><SelectValue placeholder="Choisir" /></SelectTrigger>
                    <SelectContent>{teachersList.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <Button onClick={handleCreateSlot} className="w-full" disabled={createSlot.isPending}>Ajouter</Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>

        <Tabs defaultValue="class">
          <TabsList>
            <TabsTrigger value="class">Par classe</TabsTrigger>
            <TabsTrigger value="teacher">Par enseignant</TabsTrigger>
          </TabsList>

          <TabsContent value="class" className="space-y-4">
            <Select value={selectedClassId} onValueChange={setSelectedClassId}>
              <SelectTrigger className="w-56"><SelectValue placeholder="Classe" /></SelectTrigger>
              <SelectContent>
                {classRooms.map(c => <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>)}
              </SelectContent>
            </Select>
            <TimetableGrid slots={classSlots} />
          </TabsContent>

          <TabsContent value="teacher" className="space-y-4">
            <Select value={selectedTeacherId} onValueChange={setSelectedTeacherId}>
              <SelectTrigger className="w-56"><SelectValue placeholder="Enseignant" /></SelectTrigger>
              <SelectContent>
                {teachersList.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {selectedTeacherId ? <TimetableGrid slots={teacherSlots} /> : (
              <p className="text-muted-foreground text-sm">Sélectionnez un enseignant</p>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
