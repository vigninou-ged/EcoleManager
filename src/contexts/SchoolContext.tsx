import { createContext, useContext, useState, useEffect, useMemo, ReactNode } from "react";
import { auditLogger } from "@/lib/auditLogger";
import { useAuth } from "@/contexts/AuthContext";

export interface School {
  id: string;
  name: string;
  code: string;
  city: string;
  directorName: string;
  directorTitle: string;
  contactEmail: string;
  contactPhone: string;
  logoUrl?: string;
  signatureUrl?: string;
}

interface SchoolContextType {
  currentSchool: School | null;
  /** Écoles AUTORISÉES pour l'utilisateur courant (1 seule sauf superadmin). */
  schools: School[];
  setCurrentSchool: (school: School) => void;
  updateSchoolLogo: (schoolId: string, logoUrl: string) => void;
  updateSchool: (schoolId: string, data: Partial<Omit<School, "id" | "code" | "city">>) => void;
  /** True si l'utilisateur peut switcher d'école (superadmin uniquement). */
  canSwitchSchool: boolean;
}

const SchoolContext = createContext<SchoolContextType | null>(null);

// Mock schools for development
const mockSchools: School[] = [
  { id: "sch1", name: "Lycée Excellence", code: "LYC-EXC", city: "Dakar", directorName: "M. Abdoulaye Ndiaye", directorTitle: "Directeur d'Établissement", contactEmail: "direction@lycee-excellence.sn", contactPhone: "+221 33 800 00 00" },
  { id: "sch2", name: "Collège Mariama Bâ", code: "COL-MBA", city: "Thiès", directorName: "Mme. Aïssatou Fall", directorTitle: "Directrice d'Établissement", contactEmail: "direction@college-mariama.sn", contactPhone: "+221 33 900 00 00" },
  { id: "sch3", name: "École Primaire Liberté", code: "EPR-LIB", city: "Saint-Louis", directorName: "M. Ousmane Sy", directorTitle: "Directeur", contactEmail: "direction@epl-liberte.sn", contactPhone: "+221 33 700 00 00" },
];

export function SchoolProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();

  const [allSchools, setAllSchools] = useState<School[]>(() => {
    return mockSchools.map(s => {
      const logo = localStorage.getItem(`school_logo_${s.id}`);
      const signature = localStorage.getItem(`school_signature_${s.id}`);
      let parsed: Record<string, unknown> = {};
      try {
        const savedData = localStorage.getItem(`school_data_${s.id}`);
        if (savedData) parsed = JSON.parse(savedData);
      } catch {
        console.warn(`Corrupted school data for ${s.id}, resetting.`);
        localStorage.removeItem(`school_data_${s.id}`);
      }
      return { ...s, ...parsed, ...(logo ? { logoUrl: logo } : {}), ...(signature ? { signatureUrl: signature } : {}) };
    });
  });

  // 🔒 ISOLATION STRICTE — l'utilisateur ne voit QUE les écoles auxquelles il est rattaché.
  // Superadmin = accès toutes écoles. Autres = uniquement leur school_id.
  const allowedSchools = useMemo<School[]>(() => {
    if (!user) return [];
    if (user.role === "superadmin") return allSchools;
    if (!user.school_id) return [];
    return allSchools.filter(s => s.id === user.school_id);
  }, [user, allSchools]);

  const canSwitchSchool = user?.role === "superadmin";

  const [currentSchool, setCurrentSchoolState] = useState<School | null>(null);

  // 🔒 Auto-définit l'école courante en fonction de l'utilisateur connecté.
  // Empêche toute persistance d'une école d'un autre tenant via localStorage.
  useEffect(() => {
    if (!user) {
      setCurrentSchoolState(null);
      localStorage.removeItem("current_school_id");
      return;
    }

    if (user.role === "superadmin") {
      const savedId = localStorage.getItem("current_school_id");
      const saved = savedId ? allSchools.find(s => s.id === savedId) : null;
      const next = saved || allSchools[0] || null;
      setCurrentSchoolState(next);
      if (next) localStorage.setItem("current_school_id", next.id);
      return;
    }

    // Utilisateur standard : on FORCE son école d'appartenance, peu importe le localStorage.
    const ownSchool = allowedSchools[0] || null;
    if (ownSchool) {
      const savedId = localStorage.getItem("current_school_id");
      if (savedId && savedId !== ownSchool.id) {
        auditLogger.log("UNAUTHORIZED_ACCESS", `Tentative d'accès à une école non autorisée bloquée`, {
          userId: user.id,
          userRole: user.role,
          schoolId: ownSchool.id,
          metadata: { attemptedSchoolId: savedId },
        });
      }
      localStorage.setItem("current_school_id", ownSchool.id);
      setCurrentSchoolState(ownSchool);
    } else {
      setCurrentSchoolState(null);
      localStorage.removeItem("current_school_id");
      console.warn(`🔒 User ${user.email} has no school_id assigned — access denied.`);
    }
  }, [user, allowedSchools, allSchools]);

  const setCurrentSchool = (school: School) => {
    // 🔒 Garde-fou : interdit aux non-superadmin de changer d'école.
    if (!canSwitchSchool) {
      auditLogger.log("UNAUTHORIZED_ACCESS", `Tentative de changement d'école refusée`, {
        userId: user?.id,
        userRole: user?.role,
        metadata: { attemptedSchoolId: school.id },
      });
      console.warn("🔒 School switch blocked — user not allowed.");
      return;
    }
    if (!allowedSchools.some(s => s.id === school.id)) {
      console.warn("🔒 School switch blocked — school not in allowed list.");
      return;
    }
    const previousSchool = currentSchool;
    localStorage.setItem("current_school_id", school.id);
    setCurrentSchoolState(school);
    auditLogger.log("SCHOOL_SWITCH", `Changement d'école: ${previousSchool?.name || "aucune"} → ${school.name}`, {
      schoolId: school.id,
      schoolName: school.name,
      metadata: { previousSchoolId: previousSchool?.id, previousSchoolName: previousSchool?.name },
    });
  };

  const updateSchoolLogo = (schoolId: string, logoUrl: string) => {
    if (logoUrl) {
      localStorage.setItem(`school_logo_${schoolId}`, logoUrl);
    } else {
      localStorage.removeItem(`school_logo_${schoolId}`);
    }
    setAllSchools(prev => prev.map(s => s.id === schoolId ? { ...s, logoUrl: logoUrl || undefined } : s));
    if (currentSchool?.id === schoolId) {
      setCurrentSchoolState(prev => prev ? { ...prev, logoUrl: logoUrl || undefined } : prev);
    }
  };

  const updateSchool = (schoolId: string, data: Partial<Omit<School, "id" | "code" | "city">>) => {
    localStorage.setItem(`school_data_${schoolId}`, JSON.stringify(data));
    setAllSchools(prev => prev.map(s => s.id === schoolId ? { ...s, ...data } : s));
    if (currentSchool?.id === schoolId) {
      setCurrentSchoolState(prev => prev ? { ...prev, ...data } : prev);
    }
  };

  return (
    <SchoolContext.Provider value={{ currentSchool, schools: allowedSchools, setCurrentSchool, updateSchoolLogo, updateSchool, canSwitchSchool }}>
      {children}
    </SchoolContext.Provider>
  );
}

export function useSchool() {
  const context = useContext(SchoolContext);
  if (!context) throw new Error("useSchool must be used within SchoolProvider");
  return context;
}
