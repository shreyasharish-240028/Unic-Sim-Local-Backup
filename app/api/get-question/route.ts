import { NextRequest, NextResponse } from "next/server";
import { questionBank, QuestionId } from "@/lib/questionbank";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const questionId = searchParams.get("questionId") as QuestionId;

  if (!questionId || !(questionId in questionBank)) {
    return NextResponse.json({ error: "Invalid question ID" }, { status: 400 });
  }

  const { question, options } = questionBank[questionId as keyof typeof questionBank];
  return NextResponse.json({ question, options });
}
