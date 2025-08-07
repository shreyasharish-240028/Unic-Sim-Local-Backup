import { NextRequest, NextResponse } from "next/server";
import { questionBank, QuestionId } from "@/lib/questionbank";

function shuffleArray<T>(array: T[]): T[] {
  const shuffled = [...array];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const questionId = searchParams.get("questionId") as QuestionId;

  if (!questionId || !(questionId in questionBank)) {
    return NextResponse.json({ error: "Invalid question ID" }, { status: 400 });
  }

  const { question, options, correctAnswer} = questionBank[questionId as keyof typeof questionBank];
  
  const shuffledOptions = shuffleArray(options);
  const correctOption = options.find((opt) => opt.value === correctAnswer);
  const newCorrectValue = shuffledOptions.find((opt) => opt.label === correctOption?.label)?.value;

  return NextResponse.json({ question, options: shuffledOptions, correctAnswer: newCorrectValue,
  });
}
