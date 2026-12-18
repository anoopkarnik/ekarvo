import { test, expect } from "@playwright/test";
import db from "@workspace/database/client";
import { randomUUID } from "node:crypto";

test.skip(
  process.env.PULSE_LIVE_TESTS !== "1",
  "Requires an explicitly enabled disposable local database.",
);
const date = "2026-11-09";
const get = (path: string, input: object) =>
  `/api/trpc/${path}?input=${encodeURIComponent(JSON.stringify(input))}`;
test("Jordan's approved move is dated and visible to Dev and Asha, and a stale preview is rejected", async ({
  browser,
}) => {
  const database = new URL(process.env.DATABASE_URL ?? "invalid://missing");
  if (
    !["localhost", "127.0.0.1", "::1", "[::1]"].includes(database.hostname) ||
    !/^\/pul63[a-z0-9_-]*$/i.test(database.pathname)
  )
    throw new Error(
      "PUL-63 live tests require a disposable local PostgreSQL database.",
    );
  const org = await db.organization.findFirstOrThrow({
    where: { bpo: { is: { seeded: true } } },
  });
  const account = await db.clientAccount.findFirstOrThrow({
    where: { organizationId: org.id, name: "Meridian Healthcare" },
  });
  const scope = {
    organizationId: org.id,
    accountId: account.id,
    operatingDate: date,
  };
  const recipient = await db.pulseWorkType.findFirstOrThrow({
    where: { organizationId: org.id, accountId: account.id, externalId: "q2" },
  });
  const jordan = await browser.newContext();
  const login = async (context: typeof jordan, email: string) => {
    const r = await context.request.post("/api/auth/sign-in/email", {
      data: { email, password: "password" },
      headers: { Origin: `http://localhost:${process.env.EKARVO_TEST_PORT ?? 31563}` },
    });
    expect(r.status()).toBe(200);
  };
  await login(jordan, "manager1@pulse-demo.test");
  const request = { ...scope, recipientId: recipient.id };
  const response = await jordan.request.get(
    get("pulse.workspace.recovery", request),
  );
  expect(response.status()).toBe(200);
  const board = (await response.json()).result.data;
  expect(board).toBeTruthy();
  const asha = board.people.find(
    (person: { name: string }) => person.name === "Asha Rao",
  );
  const worker = await db.pulseWorker.findUniqueOrThrow({
    where: { id: asha.id },
  });
  const absence = await db.pulseFrontlineEntry.create({
    data: {
      ...scope,
      demoRun: 0,
      kind: "LEAVE",
      status: "APPROVED",
      teamId: worker.teamId,
      workerId: worker.id,
      subject: "Disposable test leave",
      startsAt: new Date("2026-11-09T03:30:00Z"),
      endsAt: new Date("2026-11-09T05:30:00Z"),
      details: {},
    },
  });
  const payload = JSON.stringify({
    snapshot: board.snapshot,
    workerId: asha.id,
    donorId: board.donor.id,
    recipientId: board.recipient.id,
    from: "09:00",
    through: "11:00",
    minimumCoverage: 1,
  });
  try {
    const rejected = await jordan.request.post(
      "/api/trpc/pulse.frontline.change",
      {
        data: {
          ...scope,
          action: "approveTransfer",
          requestId: randomUUID(),
          from: "09:00",
          through: "11:00",
          minimumCoverage: 1,
          payload,
        },
      },
    );
    expect(rejected.status()).toBe(409);
  } finally {
    await db.pulseFrontlineEntry.delete({ where: { id: absence.id } });
  }
  const page = await jordan.newPage();
  await page.goto(
    `/pulse?page=capacity-planning&account=${encodeURIComponent(account.id)}&date=${date}&queue=${encodeURIComponent(recipient.id)}`,
  );
  await expect(
    page.getByText("Recommended: Asha Rao", { exact: false }),
  ).toBeVisible();
  const submitted = page.waitForRequest(
    (request) =>
      request.method() === "POST" &&
      request.url().includes("pulse.frontline.change"),
  );
  await page.getByRole("button", { name: "Approve transfer" }).click();
  const submittedBody = (await submitted).postDataJSON();
  await expect(
    page.getByRole("status").filter({ hasText: /saved/i }),
  ).toBeVisible();
  const replay = await jordan.request.post("/api/trpc/pulse.frontline.change", {
    data: submittedBody["0"] ?? submittedBody,
  });
  expect(replay.status()).toBe(200);
  expect((await replay.json()).result.data.duplicate).toBe(true);
  await expect(page.getByText("Saved recovery allocations")).toBeVisible();
  await page.reload();
  await page
    .getByText("Asha Rao · Denial follow-up → Appeals review", { exact: false })
    .click();
  await page.getByRole("button", { name: "Open receipt" }).click();
  await expect(page).toHaveURL(/receipt=/);
  await expect(
    page.getByText("Expected uncovered units:", { exact: false }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText("Expected uncovered units:", { exact: false }),
  ).toBeVisible();
  await page.goBack();
  await page.goForward();
  await expect(page).toHaveURL(/receipt=/);
  for (const [email, view] of [
    ["teamlead01@pulse-demo.test", "team-day-board"],
    ["asha@pulse-demo.test", "my-day"],
  ]) {
    const context = await browser.newContext();
    await login(context, email!);
    const other = await context.newPage();
    await other.goto(
      `/pulse?page=${view}&account=${encodeURIComponent(account.id)}&date=${date}`,
    );
    await expect(
      other.getByText("Asha Rao · Denial follow-up → Appeals review", {
        exact: false,
      }),
    ).toBeVisible();
    if (view === "my-day") {
      await other.goto(
        `/pulse?page=my-day&account=${encodeURIComponent(account.id)}&date=2026-11-10`,
      );
      await expect(
        other.getByText("Asha Rao · Denial follow-up → Appeals review", {
          exact: false,
        }),
      ).toHaveCount(0);
    }
    await context.close();
  }
  await page.goto(
    `/pulse?page=capacity-planning&account=unavailable-account&date=${date}`,
  );
  await expect(page.getByRole("alert").filter({ hasText: "The requested account is unavailable." })).toBeVisible();
  await page.goto(
    `/pulse?page=capacity-planning&account=${encodeURIComponent(account.id)}&date=invalid`,
  );
  await expect(
    page.getByText("The requested operating date is invalid.", {
      exact: false,
    }),
  ).toBeVisible();
  await page.goto(
    `/pulse?page=capacity-planning&account=${encodeURIComponent(account.id)}&date=${date}&queue=unavailable-queue`,
  );
  await expect(
    page.getByText("The requested queue is unavailable in this account.", {
      exact: false,
    }),
  ).toBeVisible();
  await jordan.close();
});
test.afterAll(async () => {
  await db.$disconnect();
});
