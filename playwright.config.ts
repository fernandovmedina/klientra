import { defineConfig, devices } from "@playwright/test";

// Prueba el sitio ya construido: ejecuta `pnpm build` antes de `pnpm test`.
export default defineConfig({
  testDir: "tests",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["github"], ["list"]] : "list",
  use: {
    ...devices["Pixel 7"],
    // Chrome ya instalado en la computadora y en los runners de GitHub.
    channel: "chrome",
    trace: "retain-on-failure",
  },
});
