import { chromium } from "playwright";
export async function launch(headless = true) {
  return chromium.launch({channel: "chrome", headless, args: [
    "--no-first-run", "--disable-background-networking", "--enable-webgl",
    "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"
  ]})
}
