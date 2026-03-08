import { useState, useCallback } from "react";
import { Trash2, AlertTriangle, GripVertical } from "lucide-react";
import { useDeleteScheduleSlot } from "@/hooks/useAcademicApi";
import { DAYS, TIME_SLOTS } from "@/api/types/academic";
import type { ScheduleSlot } from "@/api/types/academic";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const DAY_LABELS: Record<string, string> = {
  lundi: "Lun", mardi: "Mar", mercredi: "Mer",
  jeudi: "Jeu", vendredi: "Ven", samedi: "Sam",
};

interface TimetableGridProps {
  slots: ScheduleSlot[];
  onSlotMoved?: (slotId: string, newDay: string, newStartTime: string, newEndTime: string) => void;
  readOnly?: boolean;
}

export default function TimetableGrid({ slots, onSlotMoved, readOnly = false }: TimetableGridProps) {
  const deleteSlot = useDeleteScheduleSlot();
  const hours = TIME_SLOTS.slice(0, -1);

  const [draggedSlot, setDraggedSlot] = useState<ScheduleSlot | null>(null);
  const [dropTarget, setDropTarget] = useState<{ day: string; hour: string } | null>(null);

  // Conflict detection
  const hasConflict = useCallback((day: string, startTime: string, excludeId?: string) => {
    return slots.some(s => s.day === day && s.start_time === startTime && s.id !== excludeId);
  }, [slots]);

  const handleDragStart = (e: React.DragEvent, slot: ScheduleSlot) => {
    if (readOnly) return;
    setDraggedSlot(slot);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", slot.id);
  };

  const handleDragOver = (e: React.DragEvent, day: string, hour: string) => {
    e.preventDefault();
    if (!draggedSlot) return;
    e.dataTransfer.dropEffect = "move";
    setDropTarget({ day, hour });
  };

  const handleDragLeave = () => setDropTarget(null);

  const handleDrop = (e: React.DragEvent, day: string, hour: string) => {
    e.preventDefault();
    setDropTarget(null);
    if (!draggedSlot || readOnly) return;

    if (hasConflict(day, hour, draggedSlot.id)) {
      toast.error("Conflit : ce créneau est déjà occupé !");
      setDraggedSlot(null);
      return;
    }

    const startIdx = TIME_SLOTS.indexOf(hour);
    const duration = TIME_SLOTS.indexOf(draggedSlot.end_time) - TIME_SLOTS.indexOf(draggedSlot.start_time);
    const endTime = TIME_SLOTS[startIdx + duration] || TIME_SLOTS[startIdx + 1];

    onSlotMoved?.(draggedSlot.id, day, hour, endTime);
    setDraggedSlot(null);
  };

  const handleDragEnd = () => {
    setDraggedSlot(null);
    setDropTarget(null);
  };

  // Color palette for subjects
  const subjectColors: Record<string, string> = {};
  const palette = [
    "bg-primary/10 text-primary border-primary/20",
    "bg-chart-2/10 text-green-700 border-chart-2/20",
    "bg-chart-3/10 text-amber-700 border-chart-3/20",
    "bg-chart-4/10 text-purple-700 border-chart-4/20",
    "bg-chart-5/10 text-red-700 border-chart-5/20",
    "bg-blue-50 text-blue-700 border-blue-200",
  ];
  let colorIdx = 0;
  slots.forEach(s => {
    if (!subjectColors[s.subject_id]) {
      subjectColors[s.subject_id] = palette[colorIdx % palette.length];
      colorIdx++;
    }
  });

  return (
    <div className="overflow-x-auto rounded-xl border border-border">
      <table className="w-full border-collapse text-sm">
        <thead>
          <tr>
            <th className="p-2 border-b border-r border-border bg-muted text-muted-foreground font-semibold text-left w-20 text-xs">
              Heure
            </th>
            {DAYS.map(d => (
              <th key={d} className="p-2 border-b border-r last:border-r-0 border-border bg-muted text-muted-foreground font-semibold text-center text-xs">
                {DAY_LABELS[d]}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {hours.map(hour => (
            <tr key={hour} className="group/row">
              <td className="p-2 border-b border-r border-border text-muted-foreground font-mono text-xs bg-muted/50">
                {hour}–{TIME_SLOTS[TIME_SLOTS.indexOf(hour) + 1]}
              </td>
              {DAYS.map(day => {
                const slot = slots.find(s => s.day === day && s.start_time === hour);
                const isDropHere = dropTarget?.day === day && dropTarget?.hour === hour;
                const wouldConflict = draggedSlot && hasConflict(day, hour, draggedSlot.id);

                return (
                  <td
                    key={day}
                    className={cn(
                      "border-b border-r last:border-r-0 border-border p-1 min-w-[110px] h-16 transition-colors",
                      isDropHere && !wouldConflict && "bg-primary/5 ring-2 ring-inset ring-primary/30",
                      isDropHere && wouldConflict && "bg-destructive/5 ring-2 ring-inset ring-destructive/30",
                    )}
                    onDragOver={e => handleDragOver(e, day, hour)}
                    onDragLeave={handleDragLeave}
                    onDrop={e => handleDrop(e, day, hour)}
                  >
                    {slot ? (
                      <div
                        draggable={!readOnly}
                        onDragStart={e => handleDragStart(e, slot)}
                        onDragEnd={handleDragEnd}
                        className={cn(
                          "rounded-lg p-1.5 h-full flex flex-col justify-between group relative border cursor-grab active:cursor-grabbing transition-all",
                          subjectColors[slot.subject_id] || palette[0],
                          draggedSlot?.id === slot.id && "opacity-40 scale-95",
                        )}
                      >
                        {!readOnly && (
                          <GripVertical className="absolute top-1 left-0.5 w-3 h-3 opacity-0 group-hover:opacity-40 transition-opacity text-current" />
                        )}
                        <div className="pl-2">
                          <p className="font-semibold text-[11px] leading-tight truncate">{slot.subject_name}</p>
                          <p className="text-[10px] opacity-70 truncate">{slot.teacher_name}</p>
                        </div>
                        <p className="text-[9px] opacity-60 pl-2">{slot.room}</p>
                        {!readOnly && (
                          <button
                            onClick={() => deleteSlot.mutate(slot.id)}
                            className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 transition-opacity hover:text-destructive"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    ) : isDropHere && wouldConflict ? (
                      <div className="h-full flex items-center justify-center">
                        <AlertTriangle className="w-4 h-4 text-destructive" />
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
