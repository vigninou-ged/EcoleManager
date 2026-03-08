import { createContext, useContext, useState, ReactNode } from "react";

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
  schools: School[];
  setCurrentSchool: (school: School) => void;
  updateSchoolLogo: (schoolId: string, logoUrl: string) => void;
  updateSchool: (schoolId: string, data: Partial<Omit<School, "id" | "code" | "city">>) => void;
}

const SchoolContext = createContext<SchoolContextType | null>(null);

// Mock schools for development
const mockSchools: School[] = [
  { id: "sch1", name: "Lycée Excellence", code: "LYC-EXC", city: "Dakar", directorName: "M. Abdoulaye Ndiaye", directorTitle: "Directeur d'Établissement", contactEmail: "direction@lycee-excellence.sn", contactPhone: "+221 33 800 00 00" },
  { id: "sch2", name: "Collège Mariama Bâ", code: "COL-MBA", city: "Thiès", directorName: "Mme. Aïssatou Fall", directorTitle: "Directrice d'Établissement", contactEmail: "direction@college-mariama.sn", contactPhone: "+221 33 900 00 00" },
  { id: "sch3", name: "École Primaire Liberté", code: "EPR-LIB", city: "Saint-Louis", directorName: "M. Ousmane Sy", directorTitle: "Directeur", contactEmail: "direction@epl-liberte.sn", contactPhone: "+221 33 700 00 00" },
];

export function SchoolProvider({ children }: { children: ReactNode }) {
  const [schoolsList, setSchoolsList] = useState<School[]>(() => {
    return mockSchools.map(s => {
      const logo = localStorage.getItem(`school_logo_${s.id}`);
      const signature = localStorage.getItem(`school_signature_${s.id}`);
      const savedData = localStorage.getItem(`school_data_${s.id}`);
      const parsed = savedData ? JSON.parse(savedData) : {};
      return { ...s, ...parsed, ...(logo ? { logoUrl: logo } : {}), ...(signature ? { signatureUrl: signature } : {}) };
    });
  });

  const [currentSchool, setCurrentSchoolState] = useState<School>(() => {
    const saved = localStorage.getItem("current_school_id");
    const found = schoolsList.find(s => s.id === saved) || schoolsList[0];
    return found;
  });

  const setCurrentSchool = (school: School) => {
    localStorage.setItem("current_school_id", school.id);
    setCurrentSchoolState(school);
  };

  const updateSchoolLogo = (schoolId: string, logoUrl: string) => {
    if (logoUrl) {
      localStorage.setItem(`school_logo_${schoolId}`, logoUrl);
    } else {
      localStorage.removeItem(`school_logo_${schoolId}`);
    }
    setSchoolsList(prev => prev.map(s => s.id === schoolId ? { ...s, logoUrl: logoUrl || undefined } : s));
    if (currentSchool?.id === schoolId) {
      setCurrentSchoolState(prev => prev ? { ...prev, logoUrl: logoUrl || undefined } : prev);
    }
  };

  const updateSchool = (schoolId: string, data: Partial<Omit<School, "id" | "code" | "city">>) => {
    localStorage.setItem(`school_data_${schoolId}`, JSON.stringify(data));
    setSchoolsList(prev => prev.map(s => s.id === schoolId ? { ...s, ...data } : s));
    if (currentSchool?.id === schoolId) {
      setCurrentSchoolState(prev => prev ? { ...prev, ...data } : prev);
    }
  };

  return (
    <SchoolContext.Provider value={{ currentSchool, schools: schoolsList, setCurrentSchool, updateSchoolLogo, updateSchool }}>
      {children}
    </SchoolContext.Provider>
  );
}

export function useSchool() {
  const context = useContext(SchoolContext);
  if (!context) throw new Error("useSchool must be used within SchoolProvider");
  return context;
}
