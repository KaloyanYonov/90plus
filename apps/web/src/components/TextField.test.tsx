// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import TextField from "./TextField";

afterEach(cleanup);

it("renders a labelled single-line input that forwards native props", () => {
  const onChange = vi.fn();
  render(
    <TextField
      label="First name"
      name="firstName"
      value="Alex"
      onChange={onChange}
    />,
  );

  const input = screen.getByLabelText("First name") as HTMLInputElement;
  expect(input.tagName).toBe("INPUT");
  expect(input.name).toBe("firstName");
  expect(input.value).toBe("Alex");

  fireEvent.change(input, { target: { value: "Sam" } });
  expect(onChange).toHaveBeenCalledOnce();
});

it("renders a multiline field with a character counter", () => {
  render(
    <TextField
      multiline
      showCount
      label="Bio"
      value="Gooner"
      maxLength={500}
      onChange={() => {}}
    />,
  );

  expect(screen.getByLabelText("Bio").tagName).toBe("TEXTAREA");
  expect(screen.getByText("6/500")).toBeTruthy();
});

it("links an error message to the field", () => {
  render(
    <TextField
      label="Email"
      value=""
      error="Enter a valid email"
      onChange={() => {}}
    />,
  );

  const input = screen.getByLabelText("Email");
  expect(screen.getByRole("alert").textContent).toBe("Enter a valid email");
  expect(input.getAttribute("aria-invalid")).toBe("true");
  expect(input.getAttribute("aria-describedby")).toBe(
    screen.getByRole("alert").id,
  );
});

it("omits the counter and error row when neither applies", () => {
  render(<TextField label="Name" value="" onChange={() => {}} />);

  expect(screen.queryByRole("alert")).toBeNull();
  expect(screen.queryByText(/\/\d+/)).toBeNull();
});
