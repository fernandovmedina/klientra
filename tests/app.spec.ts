import { test as base, expect, type Page } from "@playwright/test";
import { startServer } from "./static-server";

type Server = Awaited<ReturnType<typeof startServer>>;

const test = base.extend<{ server: Server }>({
  server: async ({}, provide) => {
    const server = await startServer();
    await provide(server);
    await server.stop();
  },
});

test.beforeEach(async ({ page, server }) => {
  await page.goto(server.url);
  await expect(page.getByText("Aún no tienes clientes")).toBeVisible();
});

async function addClient(
  page: Page,
  name: string,
  total: string,
  deposit?: string,
) {
  await page.getByRole("button", { name: "Agregar cliente" }).click();
  await page.getByLabel("Nombre").fill(name);
  await page.getByLabel("Total que debe").fill(total);
  if (deposit) {
    await page.getByLabel("¿Deja abono?").check();
    await page.getByLabel("Monto del abono").fill(deposit);
  }
  await page.getByRole("button", { name: "Guardar" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
}

const row = (page: Page, name: string) =>
  page.getByRole("listitem").filter({ hasText: name });

async function pay(page: Page, name: string, amount: string) {
  await row(page, name).click();
  await page.getByLabel("Monto del abono").fill(amount);
  await page.getByRole("button", { name: "Abonar" }).click();
  await expect(page.getByRole("dialog")).toBeHidden();
}

test("agrega clientes con y sin abono y los conserva al recargar", async ({
  page,
}) => {
  await addClient(page, "María", "1,500.50", "500.25");
  await addClient(page, "Ángel", "300");
  await page.reload();

  await expect(page.getByRole("listitem")).toHaveText([
    "Ángel$300.00",
    "María$1,000.25",
  ]);
  await expect(page.getByText("Por cobrar")).toContainText("$1,300.25");
});

test("resta los abonos y no permite abonar de más", async ({ page }) => {
  await addClient(page, "María", "1000");
  await pay(page, "María", "400");
  await expect(row(page, "María")).toContainText("$600.00");

  await row(page, "María").click();
  await page.getByLabel("Monto del abono").fill("600.01");
  await expect(page.getByText("no puede ser mayor a $600.00")).toBeVisible();
  await expect(page.getByRole("button", { name: "Abonar" })).toBeDisabled();
});

test("permite nueva deuda a quien ya liquidó y a quien aún debe", async ({
  page,
}) => {
  await addClient(page, "Ana", "300");
  await pay(page, "Ana", "300");
  await expect(row(page, "Ana")).toContainText("Liquidado");

  await row(page, "Ana").click();
  await page.getByLabel("Monto de la nueva deuda").fill("150");
  await page.getByRole("button", { name: "Agregar", exact: true }).click();
  await expect(row(page, "Ana")).toContainText("$150.00");

  await row(page, "Ana").click();
  await page.getByText("Nueva deuda", { exact: true }).click();
  await page.getByLabel("Monto de la nueva deuda").fill("50");
  await page.getByRole("button", { name: "Agregar", exact: true }).click();
  await expect(row(page, "Ana")).toContainText("$200.00");
});

test("abre y guarda sin conexión", async ({ page, server }) => {
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true));
  await server.stop();

  await page.reload();
  await addClient(page, "Luis", "500");
  await pay(page, "Luis", "200");
  await page.reload();
  await expect(row(page, "Luis")).toContainText("$300.00");
});
