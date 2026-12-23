const root = document.documentElement;
const bar = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')!;

/** Matches the browser's own bar to the page behind it. */
export function paintBar() {
  bar.content = "deep" in root.dataset ? "#01030a" : root.dataset.sky === "night" ? "#081539" : "#ffffff";
}
