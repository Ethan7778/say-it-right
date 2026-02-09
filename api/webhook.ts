import crypto from "crypto";
import type { VercelRequest, VercelResponse } from "@vercel/node";
import { detectThreatOrInsult } from "../src/lib/guardrails.js";
import { sendMessengerText } from "../src/lib/messenger.js";
import { generateRewrites } from "../src/lib/openai.js";
import { getOrCreateSession, markIntroSent } from "../src/lib/session.js";

type MessengerEvent = {
  sender: { id: string };
  message?: { text?: string; is_echo?: boolean };
};

type WebhookBody = {
  object?: string;
  entry?: Array<{ messaging?: MessengerEvent[] }>;
};

async function readRawBody(req: VercelRequest): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", (chunk) => chunks.push(Buffer.from(chunk)));
    req.on("end", () => resolve(Buffer.concat(chunks)));
    req.on("error", (error) => reject(error));
  });
}

function verifySignature(rawBody: Buffer, signatureHeader?: string): boolean {
  const appSecret = process.env.FB_APP_SECRET;
  if (!appSecret || !signatureHeader) {
    return false;
  }

  const [method, signature] = signatureHeader.split("=");
  if (method !== "sha256" || !signature) {
    return false;
  }

  const expected = crypto
    .createHmac("sha256", appSecret)
    .update(rawBody)
    .digest("hex");

  const expectedBuffer = Buffer.from(expected, "hex");
  const signatureBuffer = Buffer.from(signature, "hex");
  if (expectedBuffer.length !== signatureBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuffer, signatureBuffer);
}

async function handleIncomingMessage(senderId: string, text: string): Promise<void> {
  const session = getOrCreateSession(senderId);

  if (!session.introSent) {
    markIntroSent(senderId);
    await sendMessengerText(
      senderId,
      "Hi, I can help you rewrite a message so it feels calmer and less escalatory. What are you trying to reply to?"
    );
    return;
  }

  if (detectThreatOrInsult(text)) {
    await sendMessengerText(
      senderId,
      "I can't help rewrite messages that include threats or insults. If things feel heated, consider pausing and taking a breather before replying."
    );
    return;
  }

  const result = await generateRewrites(text);

  if (result.risk === "high") {
    await sendMessengerText(
      senderId,
      "I can't help rewrite that message because it comes across as highly escalatory. Consider cooling off and focusing on facts and logistics."
    );
    return;
  }

  const options = result.rewriteOptions.slice(0, 3).filter(Boolean);
  const replyLines = [
    "Here are a few calmer options:",
    ...options.map((option, index) => `${index + 1}) ${option}`),
    "",
    `Coaching note: ${result.coachingNote}`
  ];

  await sendMessengerText(senderId, replyLines.join("\n"));
}

export default async function handler(
  req: VercelRequest,
  res: VercelResponse
): Promise<void> {
  if (req.method === "GET") {
    const verifyToken = process.env.FB_VERIFY_TOKEN;
    const mode = req.query["hub.mode"];
    const token = req.query["hub.verify_token"];
    const challenge = req.query["hub.challenge"];

    if (mode === "subscribe" && token === verifyToken) {
      res.status(200).send(challenge);
      return;
    }

    res.status(403).send("Verification failed");
    return;
  }

  if (req.method !== "POST") {
    res.status(405).send("Method Not Allowed");
    return;
  }

  const rawBody = await readRawBody(req);
  const signatureHeader = req.headers["x-hub-signature-256"] as string | undefined;
  if (!verifySignature(rawBody, signatureHeader)) {
    res.status(401).send("Invalid signature");
    return;
  }

  let body: WebhookBody;
  try {
    body = JSON.parse(rawBody.toString("utf8")) as WebhookBody;
  } catch (error) {
    res.status(400).send("Invalid JSON");
    return;
  }

  if (body.object !== "page" || !body.entry) {
    res.status(200).send("Ignored");
    return;
  }

  const events: MessengerEvent[] = [];
  for (const entry of body.entry) {
    if (entry.messaging) {
      events.push(...entry.messaging);
    }
  }

  await Promise.all(
    events.map(async (event) => {
      const senderId = event.sender?.id;
      const text = event.message?.text;
      const isEcho = event.message?.is_echo;
      if (!senderId || !text || isEcho) {
        return;
      }
      await handleIncomingMessage(senderId, text);
    })
  );

  res.status(200).send("EVENT_RECEIVED");
}
