import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { DAYS, TIME_SLOTS } from "@/api/types/academic";
import type { CreateScheduleSlotRequest } from "@/api/types/academic";
import type { Subject, Teacher } from "@/api/types";

const DAY_LABELS: Record<string, string> = {
  lundi: "Lundi", mardi: "Mardi", mercredi: "Mercredi",
  jeudi: "Jeudi", vendredi: "Vendredi", samedi: "Samedi",
};

interface Props {
  classId: string;
  subjects: Subject[];
  teachers: Teacher[];
  onSubmit: (data: CreateScheduleSlotRequest) => void;
  isPending?: boolean;
}

export default function ScheduleCreateDialog({ classId, subjects, teachers, onSubmit, isPending }: Props) {
  const [open, setOpen] = useState(false);
  const [day, setDay] = useState<string>("lundi");
  const [start, setStart] = useState("08:00");
  const [end, setEnd] = useState("09:00");
  const [subject, setSubject] = useState("");
  const [teacher, setTeacher] = useState("");
  const [room, setRoom] = useState("");

  const handleSubmit = () => {
    if (!day || !start || !end || !subject || !teacher || !room) return;
    onSubmit({
      day: day as CreateScheduleSlotRequest["day"],
      start_time: start,
      end_time: end,
      subject_id: subject,
      teacher_id: teacher,
      class_id: classId,
      room,
    });
    setOpen(false);
    setRoom("");
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button><Plus className="w-4 h-4 mr-2" />Ajouter un créneau</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Nouveau créneau</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Jour</Label>
              <Select value={day} onValueChange={setDay}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {DAYS.map(d => <SelectItem key={d} value={d}>{DAY_LABELS[d]}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Salle</Label>
              <Input placeholder="Salle 101" value={room} onChange={e => setRoom(e.target.value)} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Début</Label>
              <Select value={start} onValueChange={setStart}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{TIME_SLOTS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div>
              <Label>Fin</Label>
              <Select value={end} onValueChange={setEnd}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>{TIME_SLOTS.map(t => <SelectItem key={t} value={t}>{t}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Matière</Label>
            <Select value={subject} onValueChange={setSubject}>
              <SelectTrigger><SelectValue placeholder="Choisir" /></SelectTrigger>
              <SelectContent>{subjects.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div>
            <Label>Enseignant</Label>
            <Select value={teacher} onValueChange={setTeacher}>
              <SelectTrigger><SelectValue placeholder="Choisir" /></SelectTrigger>
              <SelectContent>{teachers.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <Button onClick={handleSubmit} className="w-full" disabled={isPending}>Ajouter</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
