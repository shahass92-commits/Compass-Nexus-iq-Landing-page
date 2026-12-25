import { initGlass } from "./glass";
import { initMotion } from "./motion";

document.documentElement.dataset.ready = "";
initGlass();
initMotion();

/* ----------------------------------------------------------------------- menu */
const menu = document.getElementById("menu")!;
menu.addEventListener("click", (e) => {
  if ((e.target as Element).closest("a")) menu.hidePopover();
});

/* ----------------------------------------------------------------- copy email */
const copy = document.querySelector<HTMLButtonElement>("[data-copy]")!;
const label = copy.querySelector<HTMLElement>("[data-copy-label]")!;
const status = document.querySelector<HTMLElement>("[data-copy-status]")!;
let timer = 0;
copy.addEventListener("click", async () => {
  const address = copy.dataset.copy!;
  let said = "Address copied";
  try {
    await navigator.clipboard.writeText(address);
  } catch {
    said = "Select and copy the address";
    getSelection()?.selectAllChildren(label);
  }
  status.textContent = said;
  if (said !== "Address copied") return;
  label.textContent = said;
  clearTimeout(timer);
  timer = window.setTimeout(() => (label.textContent = address), 1800);
});
