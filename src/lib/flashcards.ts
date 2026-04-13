import { MAX_CARDS_PER_DECK, MAX_SECTION_COUNT } from "@/lib/constants";
import { slugifyTitle } from "@/lib/utils";

type ChunkType = "concept" | "definition" | "example" | "formula" | "list";

export type GeneratedChunk = {
  heading: string;
  content: string;
  chunkType: ChunkType;
  orderIndex: number;
};

export type GeneratedCard = {
  question: string;
  answer: string;
  cardType: "basic" | "concept" | "formula";
  difficulty: "easy" | "medium" | "hard";
  sourceHeading: string;
  chunkIndex: number;
};

export async function createDeckArtifacts(rawText: string, title: string) {
  const cleaned = normalizeText(rawText);
  const sections = splitIntoSections(cleaned, title).slice(0, MAX_SECTION_COUNT);

  const chunks = sections.map((section, index) => ({
    ...section,
    orderIndex: index,
  }));

  const generatedCards = (
    await Promise.all(
      chunks.map(async (chunk, index) => {
        const heuristics = generateRuleBasedCards(chunk.content, chunk.heading, index);
        const aiCards = await generateCardsWithOllama(chunk.content, chunk.heading, index);
        return dedupeCards([...aiCards, ...heuristics]);
      }),
    )
  )
    .flat()
    .slice(0, MAX_CARDS_PER_DECK);

  return {
    summary: buildSummary(chunks),
    revisionNotes: buildRevisionNotes(chunks),
    chunks,
    cards: generatedCards,
  };
}

function normalizeText(rawText: string) {
  return rawText
    .replace(/\r/g, "\n")
    .replace(/[ \t]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/Page \d+/gi, "")
    .trim();
}

function splitIntoSections(text: string, title: string): Array<Omit<GeneratedChunk, "orderIndex">> {
  const parts = text
    .split(/\n(?=[A-Z][A-Za-z0-9 ,:()\-]{4,90}\n)/)
    .map((part) => part.trim())
    .filter(Boolean);

  const sections = parts.length > 1 ? parts : splitByParagraphs(text);

  return sections
    .map((content, index) => {
      const [firstLine, ...rest] = content.split("\n");
      const heading =
        firstLine.length >= 6 && firstLine.length <= 80
          ? firstLine.trim()
          : `${title} · Section ${index + 1}`;

      const body =
        rest.join(" ").trim().length > 50 ? rest.join(" ").trim() : content.trim();

      return {
        heading,
        content: body.slice(0, 1800),
        chunkType: inferChunkType(body),
      };
    })
    .filter((section) => section.content.length > 80);
}

function splitByParagraphs(text: string) {
  const paragraphs = text
    .split(/\n\n+/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph.length > 100);

  return paragraphs.reduce<string[]>((acc, paragraph) => {
    if (paragraph.length < 900) {
      acc.push(paragraph);
      return acc;
    }

    for (let i = 0; i < paragraph.length; i += 850) {
      acc.push(paragraph.slice(i, i + 850));
    }

    return acc;
  }, []);
}

function inferChunkType(content: string): ChunkType {
  if (/\d+\s*[=+\-/*^]/.test(content)) {
    return "formula";
  }

  if (/\n?[-•]\s/.test(content) || /\bfirst\b|\bsecond\b|\bfinally\b/i.test(content)) {
    return "list";
  }

  if (/\bfor example\b|\bconsider\b|\bif\b.+\bthen\b/i.test(content)) {
    return "example";
  }

  if (/^[A-Z][A-Za-z0-9 ()-]+:\s/.test(content) || /\bis\b|\bmeans\b/.test(content)) {
    return "definition";
  }

  return "concept";
}

function generateRuleBasedCards(content: string, heading: string, chunkIndex: number) {
  const cards: GeneratedCard[] = [];
  const topic = extractTopic(heading, content);
  const sentences = content
    .split(/(?<=[.?!])\s+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 40 && sentence.length < 260);

  const definitionMatch =
    content.match(/([A-Z][A-Za-z0-9 ()-]{2,60})\s+(?:is|are|refers to|means)\s+([^.!?]{20,220})/i) ??
    content.match(/([A-Z][A-Za-z0-9 ()-]{2,60}):\s+([^.!?]{20,220})/i);

  if (definitionMatch) {
    const subject = cleanQuestionSubject(definitionMatch[1].trim());

    if (subject) {
    cards.push({
      question: `What is ${subject}?`,
      answer: ensureSentence(definitionMatch[2].trim()),
      cardType: "basic",
      difficulty: "easy",
      sourceHeading: heading,
      chunkIndex,
    });
    }
  }

  const bulletLines = content
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /^[-•]\s+/.test(line));

  bulletLines.slice(0, 2).forEach((line) => {
    if (!topic) {
      return;
    }

    cards.push({
      question: `What is an important point about ${topic}?`,
      answer: line.replace(/^[-•]\s+/, "").trim(),
      cardType: "concept",
      difficulty: "medium",
      sourceHeading: heading,
      chunkIndex,
    });
  });

  sentences.slice(0, 3).forEach((sentence, sentenceIndex) => {
    const prompt =
      sentenceIndex === 0
        ? buildConceptQuestion(topic, sentence)
        : buildRecallQuestion(topic, sentence);

    if (!prompt) {
      return;
    }

    cards.push({
      question: prompt,
      answer: sentence,
      cardType: /\d+\s*[=+\-/*^]/.test(sentence) ? "formula" : "concept",
      difficulty: sentenceIndex === 0 ? "medium" : "hard",
      sourceHeading: heading,
      chunkIndex,
    });
  });

  return dedupeCards(cards).slice(0, 3);
}

async function generateCardsWithOllama(content: string, heading: string, chunkIndex: number) {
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
          "You create concise, specific, learner-friendly flashcards from source text.",
          "Return only valid JSON.",
          "Schema: {\"cards\":[{\"question\":\"...\",\"answer\":\"...\",\"cardType\":\"basic\"|\"concept\"|\"formula\",\"difficulty\":\"easy\"|\"medium\"|\"hard\"}]}",
          "cardType must be exactly one of: basic, concept, formula.",
          "difficulty must be exactly one of: easy, medium, hard.",
          "Prioritize accuracy over quantity.",
          "Write at most 3 cards.",
          "First read and understand the source carefully before writing any question.",
          "Check each question mentally against the source again before returning it.",
          "Do not guess, invent, or throw in random facts.",
          "Use only the information present in the source.",
          "Each question must be fully understandable on its own without saying 'this section', 'the passage', or 'the above text'.",
          "Questions must mention the actual topic, concept, definition, relationship, example, or formula explicitly.",
          "Do not write vague questions such as 'What is what?', 'What is the main idea?', 'What should a student remember?', or 'Which idea stands out?'.",
          "Do not repeat boilerplate from the heading like 'Section 2' or include raw heading artifacts in the question.",
          "If the topic name is unclear, skip that card instead of writing a generic question.",
          "For definition cards, prefer forms like 'What is X?' only when X is a real term from the source.",
          "For concept cards, prefer forms like 'How does X work?', 'Why is X important?', 'What happens when X...?', or 'What is the role of X?'.",
          "Answers should be concise, factual, and directly supported by the source.",
          "Good cards should test key concepts, definitions, relationships, examples, or formulas that are clearly supported by the text.",
          `Heading: ${heading}`,
          `Source:\n${content.slice(0, 900)}`,
        ].join("\n\n"),
      }),
      cache: "no-store",
    });

    if (!response.ok) {
      return [];
    }

    const payload = (await response.json()) as { response?: string };

    if (!payload.response) {
      return [];
    }

    const parsed = parseModelResponse(payload.response);
    if (!parsed.length) {
      return [];
    }

    return parsed.map((card) => ({
      ...card,
      sourceHeading: heading,
      chunkIndex,
    }));
  } catch {
    return [];
  }
}

function parseModelResponse(raw: string) {
  try {
    const parsed = JSON.parse(raw) as {
      cards?: Array<{
        question?: string;
        answer?: string;
        cardType?: "basic" | "concept" | "formula";
        difficulty?: "easy" | "medium" | "hard";
      }>;
    };

    return (parsed.cards ?? [])
      .filter((card) => card.question && card.answer)
      .map((card) => ({
        question: sanitizeCardText(card.question!),
        answer: sanitizeCardText(card.answer!),
        cardType: normalizeCardType(card.cardType),
        difficulty: normalizeDifficulty(card.difficulty),
      }))
      .filter((card) => isUsableCard(card.question, card.answer));
  } catch {
    return [];
  }
}

function normalizeCardType(value: string | undefined): "basic" | "concept" | "formula" {
  switch ((value ?? "").trim().toLowerCase()) {
    case "concept":
      return "concept";
    case "formula":
      return "formula";
    case "basic":
      return "basic";
    default:
      if ((value ?? "").toLowerCase().includes("formula")) {
        return "formula";
      }

      if ((value ?? "").toLowerCase().includes("concept")) {
        return "concept";
      }

      return "basic";
  }
}

function normalizeDifficulty(value: string | undefined): "easy" | "medium" | "hard" {
  switch ((value ?? "").trim().toLowerCase()) {
    case "easy":
      return "easy";
    case "hard":
      return "hard";
    case "medium":
      return "medium";
    default:
      if ((value ?? "").toLowerCase().includes("hard")) {
        return "hard";
      }

      if ((value ?? "").toLowerCase().includes("easy")) {
        return "easy";
      }

      return "medium";
  }
}

function sanitizeCardText(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

export function isUsableCard(question: string, answer: string) {
  if (question.length <= 8 || answer.length <= 8) {
    return false;
  }

  const normalizedQuestion = question.trim().toLowerCase();

  if (!normalizedQuestion.endsWith("?")) {
    return false;
  }

  if (
    normalizedQuestion === "what is what?" ||
    normalizedQuestion.includes("what should you know about") ||
    normalizedQuestion.includes("what is the key idea behind") ||
    normalizedQuestion.includes("what should a student remember") ||
    normalizedQuestion.includes("which idea stands out") ||
    normalizedQuestion.includes("main idea of section") ||
    normalizedQuestion.includes("from section") ||
    normalizedQuestion.includes("section 1") ||
    normalizedQuestion.includes("section 2") ||
    normalizedQuestion.includes("section 3") ||
    normalizedQuestion.includes("section 4") ||
    normalizedQuestion.includes("section 5")
  ) {
    return false;
  }

  return true;
}

function extractTopic(heading: string, content: string) {
  const cleanedHeading = cleanQuestionSubject(
    heading
      .replace(/·\s*Section\s*\d+/gi, "")
      .replace(/\bSection\s*\d+\b/gi, "")
      .trim(),
  );

  if (cleanedHeading) {
    return cleanedHeading;
  }

  const definitionMatch =
    content.match(/([A-Z][A-Za-z0-9 ()/-]{2,60})\s+(?:is|are|refers to|means)\s+/) ??
    content.match(/([A-Z][A-Za-z0-9 ()/-]{2,60}):\s+/);

  return cleanQuestionSubject(definitionMatch?.[1] ?? "");
}

function cleanQuestionSubject(value: string) {
  const subject = value
    .replace(/^what is\s+/i, "")
    .replace(/^define\s+/i, "")
    .replace(/^about\s+/i, "")
    .replace(/\bsection\s*\d+\b/gi, "")
    .replace(/[.:,;-]+$/g, "")
    .replace(/\s+/g, " ")
    .trim();

  if (!subject || subject.length < 2) {
    return null;
  }

  if (/^(what|this|that|it|they|these|those|section)$/i.test(subject)) {
    return null;
  }

  return subject;
}

function buildConceptQuestion(topic: string | null, sentence: string) {
  if (!topic) {
    return null;
  }

  if (/\bwhy\b/i.test(sentence)) {
    return `Why is ${topic} important?`;
  }

  if (/\bhow\b/i.test(sentence)) {
    return `How does ${topic} work?`;
  }

  return `What is the key idea behind ${topic}?`;
}

function buildRecallQuestion(topic: string | null, sentence: string) {
  if (!topic) {
    return null;
  }

  if (/\bif\b.+\bthen\b/i.test(sentence)) {
    return `What happens when ${topic} is applied?`;
  }

  if (/\bexample\b|\bfor example\b|\bfor instance\b/i.test(sentence)) {
    return `What is an example of ${topic}?`;
  }

  return `What should you know about ${topic}?`;
}

function dedupeCards(cards: GeneratedCard[]) {
  const seen = new Set<string>();

  return cards.filter((card) => {
    const key = slugifyTitle(`${card.question} ${card.answer}`);
    if (seen.has(key)) {
      return false;
    }

    seen.add(key);
    return isUsableCard(card.question, card.answer);
  });
}

function buildSummary(chunks: GeneratedChunk[]) {
  const headings = chunks.slice(0, 4).map((chunk) => chunk.heading);
  return headings.length
    ? `Covers ${headings.join(", ")}${chunks.length > 4 ? ", and more." : "."}`
    : "A generated flashcard deck.";
}

function buildRevisionNotes(chunks: GeneratedChunk[]) {
  return chunks
    .slice(0, 8)
    .map((chunk, index) => {
      const sentence =
        chunk.content
          .split(/(?<=[.?!])\s+/)
          .map((part) => part.trim())
          .find((part) => part.length > 30) || chunk.content.slice(0, 180);

      return `${index + 1}. ${chunk.heading}: ${ensureSentence(sentence)}`;
    })
    .join("\n");
}

function ensureSentence(text: string) {
  return /[.?!]$/.test(text) ? text : `${text}.`;
}
