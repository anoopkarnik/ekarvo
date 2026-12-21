import { z } from "zod";
import { periodSchema } from "./schemas";
import { dashboard } from "./queries";
import { getFrontlineBoard } from "./frontline/queries";
import { frontlineScope } from "./frontline/scope";
import { pulseRolePages } from "./navigation";
import type { PulseRole } from "./policy";

const topics = z.enum([
  "backlog",
  "forecast",
  "quality",
  "capacity",
  "service",
  "summary",
  "assignments",
  "lessons",
  "drive",
  "accent",
  "help",
]);
export const askInput = periodSchema.omit({ teamIds: true }).extend({
  operatingDate: z.iso.date(),
  question: z.string().trim().min(1).max(500),
  previous: topics.optional(),
});
type Topic = z.infer<typeof topics>;
const intents: [Topic, RegExp][] = [
  ["accent", /\b(accent|revoice|voice studio|masking)\b/],
  ["drive", /\b(drive|dispatch|automate|assign work|autonomous)\b/],
  [
    "lessons",
    /\b(coach\w*|training|lesson\w*|learn\w*|practice|quiz\w*|develop\w*|flash ?cards?)\b/,
  ],
  ["quality", /\b(quality|audit\w*|defect\w*|mistakes?|errors?|fail\w*|qa)\b/],
  ["service", /\b(sla|on time|overdue|late|deadline\w*|service level\w*)\b/],
  ["forecast", /\b(forecast\w*|next week|tomorrow|expected|predict\w*)\b/],
  ["capacity", /\b(staff\w*|capacity|coverage|hours|utili\w*|overtime)\b/],
  [
    "assignments",
    /\b(my (work|day|tasks?)|assigned|assignments?|schedule|what.s next)\b/,
  ],
  [
    "backlog",
    /\b(backlog|queue\w*|bottleneck\w*|pending|stuck|waiting|busiest|pressure|piling up)\b/,
  ],
  [
    "summary",
    /\b(brief\w*|summary|summari\w*|status|how are we|operations|progress|update|doing|today)\b/,
  ],
  ["help", /\b(help|what can you do)\b/],
];

// A local model can interpret a paraphrase. It never supplies facts, URLs or mutations.
async function classify(question: string, previous?: Topic): Promise<Topic> {
  const match = intents.find(([, pattern]) => pattern.test(question));
  if (match) return match[0];
  if (
    previous &&
    /\b(why|details|more|which one|there|that|break it down)\b/.test(question)
  )
    return previous;
  const model = process.env.PULSE_LOCAL_INTENT_MODEL;
  if (!model) return "help";
  try {
    const res = await fetch("http://127.0.0.1:11434/api/generate", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(12000),
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        options: { temperature: 0, num_predict: 20 },
        system:
          "Classify an English workplace analytics question. Use help for unrelated topics. Service means SLA, assignments means personal tasks, drive means dispatch automation. Return JSON with topic only.",
        prompt: JSON.stringify({ question, previous }),
        format: {
          type: "object",
          required: ["topic"],
          properties: { topic: { type: "string", enum: topics.options } },
        },
      }),
    });
    if (res.ok)
      return topics.parse(JSON.parse((await res.json()).response).topic);
  } catch {
    /* Typed commands still work when the local model is offline. */
  }
  return "help";
}
export async function askPulse(actor: string, input: z.infer<typeof askInput>) {
  const { question, previous, operatingDate, ...period } = input;
  const { access } = await frontlineScope(actor, input, undefined, true);
  const role = access.grant.role as PulseRole;
  const pages: readonly string[] = pulseRolePages[role];
  const operator = role === "OPERATOR";
  const text = question
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
  const target = [...pages]
    .sort((a, b) => b.length - a.length)
    .find((p) =>
      (" " + text + " ").includes(" " + p.replaceAll("-", " ") + " "),
    );
  const navigation =
    /\b(open|show|go to|navigate|take me|bring up|pull up|switch to)\b/.test(
      text,
    );
  const followUp =
    !!previous &&
    /\b(why|details|more|which one|there|that|break it down|next steps|what should i do)\b/.test(
      text,
    );
  const topic =
    target && navigation && !intents.some(([, pattern]) => pattern.test(text))
      ? "help"
      : await classify(text, previous);
  const reply = (
    answer: string,
    page?: string,
    panel?: "drive" | "accent",
  ) => ({
    answer,
    topic,
    page: page && pages.includes(page) ? page : null,
    panel: panel ?? null,
  });
  const destinations: Partial<Record<Topic, string>> = {
    forecast: role === "TEAM_LEAD" ? "forecast-review" : "forecast",
    quality: operator
      ? "my-quality"
      : role === "TEAM_LEAD"
        ? "qa-desk"
        : role === "OPS_MANAGER"
          ? "quality-coaching"
          : "quality-coverage",
    capacity: role === "OPS_MANAGER" ? "capacity-planning" : pages[0],
    service: pages[0],
    summary: pages[0],
    assignments: operator
      ? "assigned-work"
      : role === "TEAM_LEAD"
        ? "queue-assignments"
        : "work-queues",
    lessons: operator ? "my-development" : "work-coaching",
    backlog: role === "OPS_MANAGER" ? "work-queues" : pages[0],
  };
  const page = target || destinations[topic];
  const navigationReply = (destination: string) => {
    const title = destination
      .replaceAll("-", " ")
      .replace(/^my /, "your ")
      .replace(/^qa /, "QA ");
    if (destination === "forecast") return "Here's the demand forecast.";
    if (destination === "work-queues") return "Here are your work queues.";
    if (destination === "assigned-work")
      return "Here's what's assigned to you.";
    if (destination === "my-development")
      return "Here are your training materials.";
    return "I've opened " + title + " for you.";
  };
  if (topic === "drive")
    return role === "OPS_MANAGER" || role === "TEAM_LEAD"
      ? reply(
          "Here's Drive. You can review the assignments or let Drive watch the queue for ten minutes.",
          undefined,
          "drive",
        )
      : reply("A team lead or operations manager can authorize Drive.");
  if (topic === "accent")
    return reply(
      "Here’s live voice. Put on your headphones and start the microphone when you’re ready.",
      undefined,
      "accent",
    );
  if (
    target &&
    navigation &&
    !/\b(what|how|why|which|where|and|show|next|tomorrow|today)\b/.test(text)
  )
    return reply(navigationReply(target), target);
  if (topic === "help")
    return reply(
      target
        ? navigationReply(target)
        : "Ask for a briefing, check quality, or say open followed by a page name.",
      target,
    );
  if (operator || topic === "assignments" || topic === "lessons") {
    if (role === "COO_EXECUTIVE")
      return reply(
        "Open capability radar to review workforce skills.",
        "capability-radar",
      );
    const board = await getFrontlineBoard(actor, {
      ...period,
      operatingDate,
      page: operator
        ? "my-day"
        : role === "TEAM_LEAD"
          ? "team-day-board"
          : "operations-desk",
    });
    if (topic === "lessons") {
      const lessons = board.entries.filter(
        (e) => e.kind === "LESSON" && e.status === "PUBLISHED",
      );
      return reply(
        lessons.length
          ? `There are ${lessons.length} approved lessons on this board. Start with ${lessons[0]!.subject}.`
          : "There are no approved lessons on this board.",
        page,
      );
    }
    if (topic === "quality")
      return reply(
        board.metrics.qaPass === null
          ? "No sampled work is available for this period."
          : `Your pass rate is ${board.metrics.qaPass.toFixed(1)} percent across ${board.metrics.audited} reviewed items.`,
        page,
      );
    if (operator && ["forecast", "capacity", "service"].includes(topic))
      return reply(
        "I can check your assigned work, quality and lessons. Team planning needs a different role.",
      );
    const active = board.entries
      .filter(
        (e) =>
          e.kind === "WORK" &&
          e.operatingDate <= operatingDate &&
          ["ASSIGNED", "IN_PROGRESS", "REWORK"].includes(e.status),
      )
      .sort(
        (a, b) =>
          (a.dueAt ?? "~").localeCompare(b.dueAt ?? "~") ||
          (a.startsAt ?? "~").localeCompare(b.startsAt ?? "~"),
      );
    return reply(
      active.length
        ? active.length === 1
          ? `There's one open assignment. ${active[0]!.subject}.`
          : `There are ${active.length} open assignments. I'd start with ${active[0]!.subject}.`
        : "There aren't any open assignments for this day.",
      operator ? "assigned-work" : page,
    );
  }
  const {
    metrics: m,
    forecast,
    workTypes,
    trends,
  } = await dashboard(actor, period);
  const worst = [...m.queues].sort((a, b) => b.backlog - a.backlog)[0];
  const name = workTypes.find((w) => w.id === worst?.id)?.name;
  if (followUp && (topic === "backlog" || topic === "summary")) {
    const week = trends.at(-1)!;
    return reply(
      `In the last seven days, ${week.arrivals} arrived and ${week.completions} closed. The backlog changed by ${week.backlog - week.openingBacklog}. ${worst?.backlog && name ? "Review " + name + " first. It has " + worst.overdue + " overdue items." : ""}`,
      page,
    );
  }
  const pressure =
    worst?.backlog && name
      ? ` ${name} has the largest queue, with ${worst.backlog} waiting.`
      : "";
  if (topic === "forecast") {
    const weekday = (date: string) =>
      new Intl.DateTimeFormat("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      }).format(new Date(date));
    if (forecast.sufficient && text.includes("tomorrow")) {
      const day = forecast.days[0]!;
      return reply(
        `I'd expect about ${day.units} new items on ${weekday(day.date)}.`,
        page,
      );
    }
    if (forecast.sufficient && followUp)
      return reply(
        "The forecast uses the last four matching weekdays. " +
          forecast.days
            .slice(0, 3)
            .map((d) => weekday(d.date) + ", about " + d.units + " arrivals")
            .join(". ") +
          ".",
        page,
      );
    const peak = [...forecast.days].sort(
      (a, b) => (b.units ?? 0) - (a.units ?? 0),
    )[0]!;
    return reply(
      forecast.sufficient
        ? `I'd plan for about ${forecast.days.reduce((n, d) => n + (d.units ?? 0), 0)} new items over the next seven days. ${weekday(peak.date)} looks busiest, with about ${peak.units}.`
        : "I need four weeks of arrival history to estimate demand.",
      page,
    );
  }
  if (topic === "quality") {
    if (followUp && m.audited)
      return reply(
        `Across the reporting period, ${m.defectItems} of ${m.audited} reviewed items had defects. Compare the samples by procedure before assigning training.`,
        page,
      );
    const defect = [...m.defects].sort((a, b) => b.count - a.count)[0];
    return reply(
      m.qaDefectPct === null
        ? "No sampled work is available for this period."
        : `Of ${m.audited} items reviewed, ${m.defectItems} had defects.` +
            (defect
              ? ` The most frequent finding was ${defect.label}, recorded ${defect.count} times.`
              : ""),
      page,
    );
  }
  if (topic === "capacity") {
    const gap = m.capacityHours - m.demandHours;
    return reply(
      !m.paidHours
        ? "No paid hours were recorded for this period."
        : `Recorded capacity was ${Math.round(m.capacityHours)} hours against ${Math.round(m.demandHours)} hours of demand. That leaves a ${Math.round(Math.abs(gap))} hour ${gap < 0 ? "shortfall" : "surplus"} before matching skills.`,
      page,
    );
  }
  if (topic === "service")
    return reply(
      m.slaPct === null
        ? "There are no items due in this period."
        : `Of the ${m.due} items due, ${m.onTime} finished on time. That's ${m.slaPct} percent.`,
      page,
    );
  return reply(
    `${m.arrivals} items came in, and ${m.completions} were completed. ${m.backlog === m.openingBacklog ? "The backlog stayed at " + m.backlog : "The backlog " + (m.backlog > m.openingBacklog ? "grew" : "fell") + " from " + m.openingBacklog + " to " + m.backlog}.${pressure}`,
    page,
  );
}
