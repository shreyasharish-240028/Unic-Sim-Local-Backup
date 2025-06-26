import { NextRequest, NextResponse } from "next/server";
import { questionBank, QuestionId } from "@/lib/questionbank";

export async function POST(req: NextRequest) {
  const { questionId, answer } = await req.json();


  if (!questionId || !(questionId in questionBank)) {
    return NextResponse.json({ error: "Invalid question ID" }, { status: 400 });
  }
  
  const correctAnswer = questionBank[questionId as QuestionId].correctAnswer;
  const isCorrect = correctAnswer === answer;
  
  return NextResponse.json({ correct: isCorrect });
}