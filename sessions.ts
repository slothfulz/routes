import { Router } from "express";
import { z } from "zod";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";

const router = Router();

const SessionSchema = z.object({ // validation schema for incoming session data
  userId: z.string().min(1), 
  language: z.string().min(2),
  scenarioId: z.string().min(1),
  startedAt: z.iso.datetime(),
  endedAt: z.iso.datetime(),
  completionSeconds: z.number().int().nonnegative(),
  dialogueChoices: z.array(
    z.object({
      momentId: z.string().min(1),
      choiceId: z.string().min(1),
    })
  ),
  tags: z.array(z.string().min(1)).optional(),
  aggregatedImpact: z
    .object({
      communication: z.number().int(),
      confidence: z.number().int(),
      equity: z.number().int(),
    })
    .optional(),
});


router.post("/", (req, res) => {
  const parsed = SessionSchema.safeParse(req.body); // validation 
  if (!parsed.success) {
    return res.status(400).json({ error: "Invalid payload", details: parsed.error.flatten() });
  }

  const sessionId = `sess_${randomUUID()}`;
  const record = { id: sessionId, ...parsed.data, createdAt: new Date().toISOString() };

  const logPath = path.join(process.cwd(), "sessions.jsonl");
  fs.appendFileSync(logPath, JSON.stringify(record) + "\n", "utf8");

  res.json({ sessionId, saved: true });
});


export default router;