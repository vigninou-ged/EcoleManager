import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import SubjectAveragesTable from "../SubjectAveragesTable";
import type { SubjectAverage } from "@/lib/academicEngine";

describe("SubjectAveragesTable", () => {
  const mockData: SubjectAverage[] = [
    {
      subject_id: "s1",
      subject_name: "Mathématiques",
      coefficient: 4,
      moyenne_interrogation: 15,
      moyenne_devoir: 13,
      moyenne_matiere: 14,
      weighted: 56,
    },
    {
      subject_id: "s2",
      subject_name: "Français",
      coefficient: 3,
      moyenne_interrogation: 12,
      moyenne_devoir: 10,
      moyenne_matiere: 11,
      weighted: 33,
    },
  ];

  it("renders subject names", () => {
    render(<SubjectAveragesTable subjectAvgs={mockData} />);
    expect(screen.getByText("Mathématiques")).toBeInTheDocument();
    expect(screen.getByText("Français")).toBeInTheDocument();
  });

  it("renders coefficients", () => {
    render(<SubjectAveragesTable subjectAvgs={mockData} />);
    expect(screen.getByText("×4")).toBeInTheDocument();
    expect(screen.getByText("×3")).toBeInTheDocument();
  });

  it("renders averages with /20 suffix", () => {
    render(<SubjectAveragesTable subjectAvgs={mockData} />);
    expect(screen.getByText("14/20")).toBeInTheDocument();
    expect(screen.getByText("15/20")).toBeInTheDocument();
  });

  it("shows empty message when no data", () => {
    render(<SubjectAveragesTable subjectAvgs={[]} />);
    expect(screen.getByText("Aucune note")).toBeInTheDocument();
  });
});
