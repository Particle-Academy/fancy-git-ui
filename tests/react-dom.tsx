import { act, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";

(globalThis as typeof globalThis & { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
const roots = new Map<HTMLElement, Root>();

export function render(element: ReactNode) {
  const container = document.createElement("div");
  document.body.append(container);
  const root = createRoot(container);
  roots.set(container, root);
  act(() => root.render(element));
  return {
    container,
    rerender(next: ReactNode) { act(() => root.render(next)); },
    unmount() {
      if (!roots.delete(container)) return;
      act(() => root.unmount());
      container.remove();
    },
  };
}

export function cleanup() {
  for (const [container, root] of roots) {
    act(() => root.unmount());
    container.remove();
  }
  roots.clear();
}

export const fireEvent = {
  click(target: EventTarget, init: MouseEventInit = {}) {
    let dispatched = false;
    act(() => { dispatched = target.dispatchEvent(new MouseEvent("click", { bubbles: true, cancelable: true, ...init })); });
    return dispatched;
  },
  change(target: HTMLElement, init: { target: { value: string } }) {
    const setter = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(target), "value")?.set;
    if (!setter) throw new Error("The field has no native value setter");
    let dispatched = false;
    act(() => {
      setter.call(target, init.target.value);
      dispatched = target.dispatchEvent(new Event("change", { bubbles: true }));
    });
    return dispatched;
  },
};

type Text = string | RegExp;
const normalize = (text: string) => text.replace(/\s+/g, " ").trim();
function matches(value: string, expected: Text) {
  if (expected instanceof RegExp) { expected.lastIndex = 0; return expected.test(normalize(value)); }
  return normalize(value) === normalize(expected);
}
function all() { return [...document.body.querySelectorAll<HTMLElement>("*")]; }
function unique(elements: HTMLElement[], description: string): HTMLElement {
  if (elements.length !== 1) throw new Error(`Expected one ${description}, found ${elements.length}`);
  return elements[0]!;
}
function exposed(element: HTMLElement) {
  for (let node: HTMLElement | null = element; node; node = node.parentElement) {
    if (node.hidden || node.getAttribute("aria-hidden") === "true") return false;
    const style = getComputedStyle(node);
    if (style.display === "none" || style.visibility === "hidden") return false;
  }
  return true;
}
function labelledBy(element: HTMLElement) {
  return element.getAttribute("aria-labelledby")?.split(/\s+/).map((id) => document.getElementById(id)?.textContent ?? "").join(" ");
}
function nameOf(element: HTMLElement) {
  return labelledBy(element) ?? element.getAttribute("aria-label") ?? element.textContent ?? "";
}

// Roles used by the two component test files, including native field semantics.
function roleOf(element: HTMLElement) {
  const explicit = element.getAttribute("role");
  if (explicit) return explicit.split(/\s+/)[0];
  switch (element.tagName) {
    case "BUTTON": return "button";
    case "OPTION": return "option";
    case "TEXTAREA": return "textbox";
    case "H1": case "H2": case "H3": case "H4": case "H5": case "H6": return "heading";
    case "INPUT": {
      const type = (element as HTMLInputElement).type;
      if (type === "checkbox") return "checkbox";
      if (["text", "email", "tel", "url"].includes(type)) return "textbox";
      if (["button", "submit", "reset"].includes(type)) return "button";
    }
  }
}
function byRole(role: string, options: { name?: Text } = {}) {
  return all().filter((element) => roleOf(element) === role && exposed(element) && (options.name === undefined || matches(nameOf(element), options.name)));
}

export const screen = {
  getByRole(role: string, options: { name?: Text } = {}) { return unique(byRole(role, options), `${role} named ${String(options.name)}`); },
  getAllByRole(role: string, options: { name?: Text } = {}) {
    const found = byRole(role, options);
    if (!found.length) throw new Error(`No ${role} named ${String(options.name)}`);
    return found;
  },
  queryByRole(role: string, options: { name?: Text } = {}) {
    const found = byRole(role, options);
    if (found.length > 1) throw new Error(`Ambiguous ${role} named ${String(options.name)}`);
    return found[0] ?? null;
  },
  getByLabelText(label: Text) {
    const found = all().filter((element) => {
      const associated = (element as HTMLInputElement).labels;
      return (associated && [...associated].some((node) => matches(node.textContent ?? "", label)))
        || (element.hasAttribute("aria-label") && matches(element.getAttribute("aria-label")!, label))
        || (element.hasAttribute("aria-labelledby") && matches(labelledBy(element) ?? "", label));
    });
    return unique(found, `field labelled ${String(label)}`);
  },
  getByText(text: Text) {
    // Match direct text nodes, including hidden text; do not hide duplicate output.
    const found = all().filter((element) => !["SCRIPT", "STYLE"].includes(element.tagName) && matches(
      [...element.childNodes].filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent ?? "").join(""), text,
    ));
    return unique(found, `text ${String(text)}`);
  },
};
