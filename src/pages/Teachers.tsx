import DashboardLayout from "@/components/DashboardLayout";
import { useTenantData } from "@/hooks/useTenantData";
import { useTenant } from "@/contexts/TenantContext";

export default function Teachers() {
  // 🔒 Données filtrées par tenant (école courante uniquement)
  const { teachers } = useTenantData();
  const { withTenantProtection } = useTenant();

  const TeachersContent = withTenantProtection(() => (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="page-header">Enseignants</h1>
          <p className="page-subtitle">Gestion des enseignants</p>
        </div>

        <div className="glass-card p-6">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border">
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Nom</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Matière</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Classes</th>
                  <th className="text-left py-3 px-2 text-muted-foreground font-medium">Email</th>
                </tr>
              </thead>
              <tbody>
                {teachers.map(t => (
                  <tr key={t.id} className="border-b border-border/50 hover:bg-accent/50 transition-colors">
                    <td className="py-3 px-2 font-medium text-foreground">{t.name}</td>
                    <td className="py-3 px-2 text-muted-foreground">{t.subject}</td>
                    <td className="py-3 px-2 text-muted-foreground">{t.classes.join(", ")}</td>
                    <td className="py-3 px-2 text-muted-foreground">{t.email}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardLayout>
  ));

  return <TeachersContent />;
}
