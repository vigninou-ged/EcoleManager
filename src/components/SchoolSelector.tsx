import { Building2, ChevronDown } from "lucide-react";
import { useSchool } from "@/contexts/SchoolContext";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function SchoolSelector({ compact = false }: { compact?: boolean }) {
  const { currentSchool, schools, setCurrentSchool, canSwitchSchool } = useSchool();

  // 🔒 Isolation tenant : seuls les superadmins peuvent switcher d'école.
  // Les autres utilisateurs sont strictement liés à leur établissement.
  if (!canSwitchSchool || schools.length <= 1) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size={compact ? "sm" : "default"} className="gap-2 max-w-[220px]">
          <Building2 className="w-4 h-4 shrink-0 text-primary" />
          <span className="truncate text-xs font-medium">{currentSchool?.name || "Sélectionner une école"}</span>
          <ChevronDown className="w-3 h-3 shrink-0 text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-64">
        {schools.map((school) => (
          <DropdownMenuItem
            key={school.id}
            onClick={() => setCurrentSchool(school)}
            className={cn(
              "flex flex-col items-start gap-0.5 cursor-pointer",
              school.id === currentSchool?.id && "bg-primary/10"
            )}
          >
            <span className="font-medium text-sm">{school.name}</span>
            <span className="text-xs text-muted-foreground">{school.code} — {school.city}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
