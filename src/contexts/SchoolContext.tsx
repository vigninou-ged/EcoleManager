import { createContext, useContext, useState, ReactNode } from "react";

export interface School {
  id: string;
  name: string;
  code: string;
  city: string;
}

interface SchoolContextType {
  currentSchool: School | null;
  schools: School[];
  setCurrentSchool: (school: School) => void;
}

const SchoolContext = createContext<SchoolContextType | null>(null);

// Mock schools for development
const mockSchools: School[] = [
  { id: "sch1", name: "Lycée Excellence", code: "LYC-EXC", city: "Dakar" },
  { id: "sch2", name: "Collège Mariama Bâ", code: "COL-MBA", city: "Thiès" },
  { id: "sch3", name: "École Primaire Liberté", code: "EPR-LIB", city: "Saint-Louis" },
];

export function SchoolProvider({ children }: { children: ReactNode }) {
  const [currentSchool, setCurrentSchoolState] = useState<School>(() => {
    const saved = localStorage.getItem("current_school_id");
    return mockSchools.find(s => s.id === saved) || mockSchools[0];
  });

  const setCurrentSchool = (school: School) => {
    localStorage.setItem("current_school_id", school.id);
    setCurrentSchoolState(school);
  };

  return (
    <SchoolContext.Provider value={{ currentSchool, schools: mockSchools, setCurrentSchool }}>
      {children}
    </SchoolContext.Provider>
  );
}

export function useSchool() {
  const context = useContext(SchoolContext);
  if (!context) throw new Error("useSchool must be used within SchoolProvider");
  return context;
}
