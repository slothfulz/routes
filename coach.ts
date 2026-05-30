import { Router } from "express";
import { z } from "zod";
import fs from "fs";
import path from "path";
import OpenAI from "openai";

const coachRouter = Router();
const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

const CoachRequestSchema = z.object({
  sessionId: z.string().min(1),
  language: z.string().optional(),
});


function readJsonl(filePath: string): any[] {
  if (!fs.existsSync(filePath)) return [];
  return fs
    .readFileSync(filePath, "utf8")
    .split("\n")
    .filter(Boolean)
    .map((line) => JSON.parse(line));
}

coachRouter.post("/", async (req, res) => {
  const parsed = CoachRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: "Invalid payload",
      details: parsed.error.issues,
    });
  }

  if (!process.env.OPENAI_API_KEY) {
    return res.status(500).json({ error: "Missing OPENAI_API_KEY" });
  }

  const dataDir = path.join(process.cwd(), "data");
  const sessionsPath = path.join(dataDir, "sessions.jsonl");
  const sessions = readJsonl(sessionsPath);

  const session = sessions.find((s) => s.id === parsed.data.sessionId);
  if (!session) {
    return res.status(404).json({ error: "Session not found" });
  }

  const language = parsed.data.language ?? session.language ?? "en";

  const sessionFacts = {
    scenarioId: session.scenarioId,
    taskResult: session.taskResult,
    completionSeconds: session.completionSeconds,
    dialogueChoices: session.dialogueChoices,
  };

  try {
    const response = await client.responses.create({
      model: "gpt-4o-mini",
      input: [
        {
          role: "system",
          content:
            `You are a coach providing feedback to a user based on their performance in a training simulation. The user has completed a scenario with the following facts: ${JSON.stringify(sessionFacts)}. Based on this, identify 3 strengths, 3 areas for improvement, and suggest 3 specific phrases the user could have said to achieve a better outcome. ` +
             `Return your response in the following JSON format with concise points (max 100 characters each): ` +
             ` 
Return ONLY valid JSON with this exact shape: 
{
  "strengths": string[],
  "improvements": string[],
  "suggestedPhrases": string[]
}
Be concise. Limit each string value to 100 characters. Output language: ${language}.`,
        },
        {
          role: "user",
          content: JSON.stringify(sessionFacts, null, 2),
        },
      ],
      temperature: 0.4,
    });

    // Responses API gives structured output blocks
    const text = response.output_text;

    let coaching;
    try {
      coaching = JSON.parse(text);
    } catch {
      return res.status(500).json({
        error: "Model returned non-JSON",
        raw: text,
      });
    }

    return res.json({
      sessionId: session.id,
      scenarioId: session.scenarioId,
      ...coaching,
    });
  } catch (err: any) {
    console.error("OpenAI error:", err?.message ?? err);
    return res.status(500).json({ error: "Coaching generation failed" });
  }
});

export default coachRouter;
