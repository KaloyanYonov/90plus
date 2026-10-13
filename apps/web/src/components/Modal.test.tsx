// @vitest-environment jsdom
import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import Modal from "./Modal";

afterEach(cleanup);

function renderModal(onClose = vi.fn()) {
  render(
    <Modal title="Welcome" description="Say hello" onClose={onClose}>
      <button type="button">Inside</button>
    </Modal>,
  );
  return onClose;
}

it("renders an accessible dialog with its title, description and content", () => {
  renderModal();

  expect(screen.getByRole("dialog", { name: "Welcome" })).toBeTruthy();
  expect(screen.getByText("Say hello")).toBeTruthy();
  expect(screen.getByRole("button", { name: "Inside" })).toBeTruthy();
});

it("closes from the close button, Escape and the backdrop only", () => {
  const onClose = renderModal();

  fireEvent.click(screen.getByRole("button", { name: "Inside" }));
  fireEvent.click(screen.getByRole("dialog"));
  expect(onClose).not.toHaveBeenCalled();

  fireEvent.click(screen.getByRole("button", { name: "Close" }));
  fireEvent.keyDown(window, { key: "Escape" });
  fireEvent.click(screen.getByRole("dialog").parentElement as HTMLElement);
  expect(onClose).toHaveBeenCalledTimes(3);
});
