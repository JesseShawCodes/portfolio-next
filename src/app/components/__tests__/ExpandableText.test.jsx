import React from "react";
import { fireEvent, render, screen } from "@testing-library/react";
import ExpandableText from "../ExpandableText";

describe("ExpandableText", () => {
  it("renders short messages without a toggle", () => {
    render(<ExpandableText text="Initial commit" />);

    expect(screen.getByText("Initial commit")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("shows only the subject line until expanded", () => {
    const message = "Subject line\n\n* Bullet one\n* Bullet two";

    render(
      <ExpandableText
        text={message}
        showMoreLabel="Show more"
        showLessLabel="Show less"
      />
    );

    expect(screen.getByText("Subject line")).toBeInTheDocument();
    expect(screen.queryByText(/\* Bullet one/)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Show more" }));

    expect(
      screen.getByText((_, element) => element?.textContent === message)
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Show less" })).toHaveAttribute(
      "aria-expanded",
      "true"
    );

    fireEvent.click(screen.getByRole("button", { name: "Show less" }));

    expect(screen.getByText("Subject line")).toBeInTheDocument();
    expect(screen.queryByText(/\* Bullet one/)).not.toBeInTheDocument();
  });

  it("does not show a toggle when trailing newlines have no body", () => {
    render(<ExpandableText text={"Subject only\n\n"} />);

    expect(screen.getByText("Subject only")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });
});
