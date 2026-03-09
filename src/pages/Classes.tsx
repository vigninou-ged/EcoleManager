import { Users } from "lucide-react";
import DashboardLayout from "@/components/DashboardLayout";
import { useTenantData } from "@/hooks/useTenantData";
import { useTenant } from "@/contexts/TenantContext";

export default function Classes() {
  // 🔒 Données filtrées par tenant (école courante uniquement)
  const { classes, students, absences, getStudentAverage } = useTenantData();
  const { withTenantProtection } = useTenant();

  const classData = classes.map(c => {
    const classStudents = students.filter(s => s.class === c);
    const avgs = classStudents.map(s => getStudentAverage(s.id));
    const avg = avgs.length ? Math.round((avgs.reduce((a, b) => a + b, 0) / avgs.length) * 100) / 100 : 0;
    const absCount = absences.filter(a => classStudents.some(s => s.id === a.studentId)).length;
    return { name: c, students: classStudents.length, average: avg, absences: absCount };
  });

  const ClassesContent = withTenantProtection(() => (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="page-header">Classes</h1>
          <p className="page-subtitle">Gestion des classes</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {classData.map(c => (
            <div key={c.name} className="glass-card p-6">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <Users className="w-5 h-5 text-primary" />
                </div>
                <h3 className="font-semibold text-foreground text-lg">{c.name}</h3>
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Élèves</span>
                  <span className="font-medium text-foreground">{c.students}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Moyenne</span>
                  <span className="font-medium text-foreground">{c.average}/20</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Absences</span>
                  <span className="font-medium text-foreground">{c.absences}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </DashboardLayout>
  ));

  return <ClassesContent />;
}
