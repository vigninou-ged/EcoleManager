import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import StudentCharts from "../StudentCharts";

// recharts uses ResizeObserver
class ResizeObserverMock {
  observe() {}
  unobserve() {}
  disconnect() {}
}
globalThis.ResizeObserver = ResizeObserverMock as any;

describe("StudentCharts", () => {
  const props = {
    termEvolution: [
      { trimestre: "T1", moyenne: 12 },
      { trimestre: "T2", moyenne: 14 },
    ],
    subjectPerformance: [
      { subject: "Maths", interro: 15, devoir: 13, moyenne: 14 },
    ],
    absencesByTerm: [
      { trimestre: "T1", absences: 3 },
      { trimestre: "T2", absences: 1 },
    ],
  };

  it("renders chart titles", () => {
    render(<StudentCharts {...props} />);
    expect(screen.getByText("Évolution des moyennes")).toBeInTheDocument();
    expect(screen.getByText("Performance par matière")).toBeInTheDocument();
    expect(screen.getByText("Absences par trimestre")).toBeInTheDocument();
  });

  it("renders without crashing with empty data", () => {
    render(
      <StudentCharts
        termEvolution={[]}
        subjectPerformance={[]}
        absencesByTerm={[]}
      />
    );
    expect(screen.getByText("Évolution des moyennes")).toBeInTheDocument();
  });
});
