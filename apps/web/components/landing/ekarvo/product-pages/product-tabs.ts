import type { KeyboardEvent } from "react";

export function navigateProductTabs(event: KeyboardEvent<HTMLElement>) {
  if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;

  const tabs = Array.from(
    event.currentTarget.querySelectorAll<HTMLButtonElement>("[role='tab']"),
  );
  const index = tabs.indexOf(event.target as HTMLButtonElement);
  if (index < 0) return;

  const offset = event.key === "ArrowLeft" ? -1 : 1;
  const next = event.key === "Home" ? 0
    : event.key === "End" ? tabs.length - 1
    : (index + offset + tabs.length) % tabs.length;
  event.preventDefault();
  tabs[next]?.focus();
  tabs[next]?.click();
}
