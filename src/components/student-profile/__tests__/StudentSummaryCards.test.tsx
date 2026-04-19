import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import StudentSummaryCards from "../StudentSummaryCards";

describe("StudentSummaryCards", () => {
  const props = {
    moyenneGenerale: 14.5,
    rank: 3,
    totalStudents: 30,
    status: "ADMIS",
    absencesCount: 2,
    evaluationsCount: 12,
  };

  it("renders moyenne générale", () => {
    render(<StudentSummaryCards {...props} />);
    expect(screen.getByText("14.5/20")).toBeInTheDocument();
  });

  it("renders rank", () => {
    render(<StudentSummaryCards {...props} />);
    expect(screen.getByText("3/30")).toBeInTheDocument();
  });

  it("renders status with correct color class", () => {
    render(<StudentSummaryCards {...props} />);
    const status = screen.getByText("ADMIS");
    expect(status).toBeInTheDocument();
    expect(status.className).toContain("text-green-600");
  });

  it("renders AJOURNÉ with yellow color", () => {
    render(<StudentSummaryCards {...{ ...props, status: "AJOURNÉ" }} />);
    expect(screen.getByText("AJOURNÉ").className).toContain("text-yellow-600");
  });

  it("renders REFUSÉ with destructive color", () => {
    render(<StudentSummaryCards {...{ ...props, status: "REFUSÉ" }} />);
    expect(screen.getByText("REFUSÉ").className).toContain("text-destructive");
  });

  it("renders absences and evaluations counts", () => {
    render(<StudentSummaryCards {...props} />);
    expect(screen.getByText("2")).toBeInTheDocument();
    expect(screen.getByText("12")).toBeInTheDocument();
  });
});
