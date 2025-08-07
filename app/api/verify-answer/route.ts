import { NextRequest, NextResponse } from "next/server";
import { questionBank, QuestionId } from "@/lib/questionbank";

export async function POST(req: NextRequest) {
  const { questionId, answer } = await req.json();


  if (!questionId || !(questionId in questionBank)) {
    return NextResponse.json({ error: "Invalid question ID" }, { status: 400 });
  }
  
  const question = questionBank[questionId as QuestionId];
  const correctOption = question.options.find(opt => opt.value === question.correctAnswer);
  
  // const correctAnswer = questionBank[questionId as QuestionId].correctAnswer;
  const isCorrect = correctOption?.label === answer;
  
  return NextResponse.json({ correct: isCorrect });
}