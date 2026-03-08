import { useState } from "react";
import { Printer } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useScheduleByClass, useScheduleByTeacher, useCreateScheduleSlot, useClassRooms } from "@/hooks/useAcademicApi";
import { useSubjects, useTeachers } from "@/hooks/useApi";
import { schedulesApi } from "@/api/schedulesApi";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import TimetableGrid from "@/components/schedule/TimetableGrid";
import ScheduleCreateDialog from "@/components/schedule/ScheduleCreateDialog";

export default function Schedule() {
  const { data: classRooms = [] } = useClassRooms();
  const { data: teachersList = [] } = useTeachers();
  const { data: subjectsList = [] } = useSubjects();
  const queryClient = useQueryClient();

  const [selectedClassId, setSelectedClassId] = useState(classRooms[0]?.id ?? "cl1");
  const [selectedTeacherId, setSelectedTeacherId] = useState("");

  const { data: classSlots = [] } = useScheduleByClass(selectedClassId);
  const { data: teacherSlots = [] } = useScheduleByTeacher(selectedTeacherId);
  const createSlot = useCreateScheduleSlot();

  const handleSlotMoved = async (slotId: string, newDay: string, newStartTime: string, newEndTime: string) => {
    try {
      await schedulesApi.update(slotId, { day: newDay as any, start_time: newStartTime, end_time: newEndTime });
      queryClient.invalidateQueries({ queryKey: ["schedules"] });
      toast.success("Créneau déplacé");
    } catch {
      toast.error("Erreur lors du déplacement");
    }
  };

  const handlePrint = () => window.print();

  return (
    <DashboardLayout role="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h1 className="page-header">Emploi du temps</h1>
            <p className="page-subtitle">Glissez-déposez les créneaux pour réorganiser l'emploi du temps</p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={handlePrint}>
              <Printer className="w-4 h-4 mr-2" />Imprimer
            </Button>
            <ScheduleCreateDialog
              classId={selectedClassId}
              subjects={subjectsList}
              teachers={teachersList}
              onSubmit={data => createSlot.mutate(data)}
              isPending={createSlot.isPending}
            />
          </div>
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
            <TimetableGrid slots={classSlots} onSlotMoved={handleSlotMoved} />
          </TabsContent>

          <TabsContent value="teacher" className="space-y-4">
            <Select value={selectedTeacherId} onValueChange={setSelectedTeacherId}>
              <SelectTrigger className="w-56"><SelectValue placeholder="Enseignant" /></SelectTrigger>
              <SelectContent>
                {teachersList.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}
              </SelectContent>
            </Select>
            {selectedTeacherId ? (
              <TimetableGrid slots={teacherSlots} onSlotMoved={handleSlotMoved} />
            ) : (
              <p className="text-muted-foreground text-sm">Sélectionnez un enseignant</p>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
