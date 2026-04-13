type GradeResult = {
  score: number;
  verdict: "correct" | "partial" | "incorrect";
  feedback: string;
};

export async function gradeAnswerWithOllama(input: {
  question: string;
  originalAnswer: string;
  userAnswer: string;
}) {
  const baseUrl = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";
  const model = process.env.OLLAMA_MODEL || "qwen2:0.5b";

  try {
    const response = await fetch(`${baseUrl}/api/generate`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        format: "json",
        stream: false,
        prompt: [
          "You are a strict but realistic teacher checking an exam answer.",
          "Return only valid JSON.",
          'Schema: {"score":0-10,"feedback":"..."}',
          "Score each question out of 10 marks.",
          "You will receive exactly these three inputs: question, userAnswer, and originalAnswer.",
          "Read the original answer carefully and understand its core meaning.",
          "Read the student's answer carefully and understand what the student is trying to say.",
          "Compare the student's answer against the original answer based on semantic meaning, factual accuracy, and completeness.",
          "Judge only against the original answer provided here. Do not invent missing reference facts from outside it.",
          "Allow concise paraphrasing when it preserves the same meaning.",
          "Be strict: if the student's answer does not align with the original answer, you may and should give 0 marks.",
          "Since you are an LLM, you must take care of edge cases like gibberish text, random words, or very unrelated answers. In such cases, do strict marking and give 0.",
          "Do not reward gibberish, random strings, vague filler, or unrelated statements.",
          "Do not say an answer is correct unless the marks genuinely support that claim.",
          "Use this rubric: 0 = blank, gibberish, or fully wrong; 1-3 = mostly wrong with only a faint relevant trace; 4-7 = partially correct but incomplete or mixed with mistakes; 8-10 = essentially correct.",
          "Feedback must be brief, factual, and consistent with the marks. Never praise a wrong answer.",
          `question: ${input.question}`,
          `originalAnswer: ${input.originalAnswer}`,
          `userAnswer: ${input.userAnswer || "(blank)"}`,
        ].join("\n\n"),
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      return fallbackGrade(input);
    }

    const payload = (await response.json()) as { response?: string };
    const parsed = payload.response ? JSON.parse(payload.response) : null;
    const normalized = normalizeGradeResult(parsed);

    if (!normalized || isInconsistentGrade(normalized, input)) {
      return fallbackGrade(input);
    }

    return normalized;
  } catch {
    return fallbackGrade(input);
  }
}

function normalizeGradeResult(value: unknown): GradeResult | null {
  if (!value || typeof value !== "object") {
    return null;
  }

  const candidate = value as {
    score?: unknown;
    feedback?: unknown;
  };

  const score = typeof candidate.score === "number" ? Math.max(0, Math.min(10, candidate.score)) : null;
  const feedback = typeof candidate.feedback === "string" ? candidate.feedback.trim() : "";

  if (score === null) {
    return null;
  }

  return {
    score,
    verdict: verdictFromScore(score),
    feedback: feedback || "Evaluated against the stored flashcard answer.",
  };
}

function fallbackGrade(input: { originalAnswer: string; userAnswer: string }) {
  const expected = normalize(input.originalAnswer);
  const actual = normalize(input.userAnswer);

  if (!actual) {
    return {
      score: 0,
      verdict: "incorrect" as const,
      feedback: "No answer was provided.",
    };
  }

  if (expected === actual || actual.includes(expected) || expected.includes(actual)) {
    return {
      score: 10,
      verdict: "correct" as const,
      feedback: "Your answer matches the expected idea closely.",
    };
  }

  const overlap = tokenOverlap(expected, actual);

  if (overlap >= 0.55) {
    return {
      score: Math.max(1, Math.min(9, Math.round(overlap * 10))),
      verdict: "partial" as const,
      feedback: "Your answer is partially correct but misses some expected details.",
    };
  }

  return {
    score: Math.max(0, Math.min(4, Math.round(overlap * 4))),
    verdict: "incorrect" as const,
    feedback: "Your answer does not align closely enough with the expected answer.",
  };
}

function normalize(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
}

function tokenOverlap(expected: string, actual: string) {
  const expectedTokens = new Set(expected.split(" ").filter(Boolean));
  const actualTokens = new Set(actual.split(" ").filter(Boolean));

  if (!expectedTokens.size || !actualTokens.size) {
    return 0;
  }

  let matches = 0;
  expectedTokens.forEach((token) => {
    if (actualTokens.has(token)) {
      matches += 1;
    }
  });

  return matches / expectedTokens.size;
}

function verdictFromScore(score: number): GradeResult["verdict"] {
  if (score >= 8) {
    return "correct";
  }

  if (score >= 4) {
    return "partial";
  }

  return "incorrect";
}

function isInconsistentGrade(
  grade: GradeResult,
  input: { originalAnswer: string; userAnswer: string },
) {
  const actual = normalize(input.userAnswer);
  const feedback = grade.feedback.toLowerCase();

  if (!actual && grade.score > 0) {
    return true;
  }

  if (looksLikeRandomText(actual) && grade.score > 0) {
    return true;
  }

  if (
    grade.score <= 3 &&
    /\bgreat answer\b|\bcorrect\b|\bwell done\b|\bexcellent\b|\byour understanding is correct\b/.test(
      feedback,
    )
  ) {
    return true;
  }

  if (grade.score === 0 && /\bcorrect\b|\baccurate\b|\baligns\b/.test(feedback)) {
    return true;
  }

  return false;
}

function looksLikeRandomText(value: string) {
  const tokens = value.split(" ").filter(Boolean);

  if (!tokens.length) {
    return false;
  }

  if (tokens.length === 1) {
    return /[0-9]/.test(tokens[0]) || !/[aeiou]/.test(tokens[0]);
  }

  const randomLookingTokens = tokens.filter(
    (token) => token.length >= 6 && /[0-9]/.test(token) && !/[aeiou]/.test(token),
  ).length;

  return randomLookingTokens === tokens.length;
}
