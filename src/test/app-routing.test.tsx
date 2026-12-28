import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { AdmissionEnquiryDialog } from "@/components/site/EnquiryForm";
import { resetSite } from "@/lib/site-store";
import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({ routeTree, context: { queryClient: new QueryClient() } });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });
});

describe("Admission enquiry modal", () => {
  beforeEach(() => resetSite());

  it("renders within the dynamic viewport wrapper and submits an admission enquiry", () => {
    const onOpenChange = vi.fn();
    render(<AdmissionEnquiryDialog open defaultSubject="Foundation Training Course" onOpenChange={onOpenChange} />);

    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveClass("modal-viewport-panel");
    expect(dialog.parentElement).toHaveClass("modal-viewport-overlay");
    expect(screen.getByText("Ask the Admissions Desk")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Full name"), { target: { value: "Aarav Sharma" } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "aarav@example.com" } });
    fireEvent.change(screen.getByLabelText("Message"), { target: { value: "Please share intake dates and fee details." } });
    fireEvent.click(screen.getByRole("button", { name: "Submit Admission Enquiry" }));

    expect(screen.getByText("Enquiry recorded")).toBeInTheDocument();
  });
});
