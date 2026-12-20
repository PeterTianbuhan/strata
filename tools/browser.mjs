import { chromium, webkit } from "playwright";
export async function launch(headless = true) {
  if(process.env.WEBKIT)return webkit.launch({headless,executablePath:process.env.WEBKIT==='1'?undefined:process.env.WEBKIT})
  return chromium.launch({channel: "chrome", headless, args: [
    "--no-first-run", "--disable-background-networking", "--enable-webgl",
    "--ignore-gpu-blocklist", "--enable-unsafe-swiftshader"
  ]})
}
