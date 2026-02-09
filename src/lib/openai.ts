import OpenAI from "openai";

export type RewriteResult = {
  risk: "low" | "medium" | "high";
  rewriteOptions: string[];
  coachingNote: string;
};

const SYSTEM_PROMPT = [
  "You are a Divorce Communication Filter Coach.",
  "Your job is to rewrite a user's draft message so it is calmer, clearer, and less escalatory.",
  "Keep the user's intent and voice.",
  "Never give legal advice.",
  "If the user's draft includes threats, insults, or extreme escalation, set risk to high and do not provide rewrites.",
  "Output only JSON with keys: risk, rewriteOptions, coachingNote."
].join(" ");

export async function generateRewrites(draft: string): Promise<RewriteResult> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error("Missing OPENAI_API_KEY");
  }

  const client = new OpenAI({ apiKey });
  const response = await client.chat.completions.create({
    model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
    response_format: { type: "json_object" },
    messages: [
      { role: "system", content: SYSTEM_PROMPT },
      {
        role: "user",
        content: [
          "Here is the draft message the user wants to send:",
          draft,
          "Provide 2-3 rewritten options unless risk is high."
        ].join("\n")
      }
    ],
    temperature: 0.4
  });

  const content = response.choices[0]?.message?.content;
  if (!content) {
    throw new Error("OpenAI response was empty");
  }

  let parsed: RewriteResult;
  try {
    parsed = JSON.parse(content) as RewriteResult;
  } catch (error) {
    throw new Error("OpenAI response was not valid JSON");
  }

  return parsed;
}
