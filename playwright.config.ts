import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  use: { baseURL: "http://localhost:4173", actionTimeout: 10_000 },
  // Firefox e WebKit repetem só o que mais muda de um motor para outro: foco, janela, digitação e colar.
  projects: [
    { name: "chromium", use: { browserName: "chromium" } },
    { name: "firefox", testMatch: /(^|\/)(camadas|campos|defeitos-sistema|editor-texto|pinga10-data-grid|pinga10-message-input|vidro-campos|vidro-foco-de-volta)\.spec\.ts/, use: { browserName: "firefox" } },
    { name: "webkit", testMatch: /(^|\/)(camadas|campos|defeitos-sistema|editor-texto|pinga10-data-grid|pinga10-message-input|vidro-campos|vidro-foco-de-volta)\.spec\.ts/, use: { browserName: "webkit" } },
  ],
  webServer: { command: "npm --prefix vitrine run build && npm --prefix vitrine run preview", url: "http://localhost:4173", reuseExistingServer: false, timeout: 60_000 },
});
