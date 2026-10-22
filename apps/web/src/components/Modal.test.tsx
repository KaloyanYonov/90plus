// @vitest-environment jsdom
import "../test/dialogStub";
import { afterEach, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import Modal from "./Modal";

afterEach(cleanup);

function modal(isOpen: boolean, onClose = vi.fn()) {
  return (
    <Modal title="Create post" isOpen={isOpen} onClose={onClose}>
      <button type="button">First</button>
      <button type="button">Last</button>
    </Modal>
  );
}

function openModal(onClose = vi.fn()) {
  render(modal(true, onClose));
  return onClose;
}

it("renders nothing while closed", () => {
  render(modal(false));

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.body.style.overflow).toBe("");
});

it("opens as a modal dialog labelled by its title", () => {
  openModal();

  const dialog = screen.getByRole("dialog") as HTMLDialogElement;
  expect(dialog.open).toBe(true);
  expect(
    document.getElementById(dialog.getAttribute("aria-labelledby")!)
      ?.textContent,
  ).toBe("Create post");
  expect(document.body.style.overflow).toBe("hidden");
});

it("renders image previews without a background, header bar, or padding", () => {
  render(
    <Modal title="Image preview" variant="image" isOpen onClose={vi.fn()}>
      <p>Image</p>
    </Modal>,
  );

  const dialog = screen.getByRole("dialog", { name: "Image preview" });
  expect(
    within(dialog).getByRole("heading", { name: "Image preview" }).className,
  ).toBe("sr-only");
  expect(dialog.classList.contains("bg-transparent")).toBe(true);
  expect(dialog.classList.contains("bg-raised")).toBe(false);
  expect(
    within(dialog).getByRole("banner").classList.contains("absolute"),
  ).toBe(true);
  expect(within(dialog).getByText("Image").parentElement?.className).toBe("");
});

it.each([
  ["the backdrop", () => fireEvent.mouseDown(screen.getByRole("dialog"))],
  ["Escape", () => fireEvent(screen.getByRole("dialog"), new Event("cancel"))],
])("closes on %s", (_, close) => {
  const onClose = openModal();

  close();

  expect(onClose).toHaveBeenCalledTimes(1);
});

it("renders its actions in the header", () => {
  render(
    <Modal
      title="Create post"
      isOpen
      onClose={vi.fn()}
      actions={<button type="button">Save</button>}
    >
      <p>Body</p>
    </Modal>,
  );

  expect(
    within(screen.getByRole("banner")).getByRole("button", { name: "Save" }),
  ).toBeTruthy();
});

it("stays open when the content inside it is clicked", () => {
  const onClose = openModal();

  fireEvent.mouseDown(screen.getByRole("button", { name: "First" }));

  expect(onClose).not.toHaveBeenCalled();
});

it("supports scrolling tall modal content within the viewport", () => {
  render(
    <Modal title="Welcome" isOpen scrollable onClose={vi.fn()}>
      <p>Long content</p>
    </Modal>,
  );

  const dialog = screen.getByRole("dialog");
  expect(dialog.classList.contains("overflow-y-auto")).toBe(true);
  expect(dialog.classList.contains("max-h-[calc(100dvh-2rem)]")).toBe(true);
});

it("unlocks the page once it closes", () => {
  const { rerender } = render(modal(true));
  expect(document.body.style.overflow).toBe("hidden");

  rerender(modal(false));

  expect(screen.queryByRole("dialog")).toBeNull();
  expect(document.body.style.overflow).toBe("");
});
