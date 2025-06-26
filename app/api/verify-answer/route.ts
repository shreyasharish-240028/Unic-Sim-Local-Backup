import { NextRequest, NextResponse } from "next/server";

const questionBank = {
  "vid1-q1": { correctAnswer: "c" },
  "vid2-q1": { correctAnswer: "b" },
  "vid3-q1": { correctAnswer: "a" },
  "vid4-q1": { correctAnswer: "d" },
  "vid5-q1": { correctAnswer: "c" },
  "vid6-q1": { correctAnswer: "b" },
  "vid7-q1": { correctAnswer: "a" },
  // vid2/3/4
};

type QuestionId = keyof typeof questionBank;

export async function POST(req: NextRequest) {
  const { questionId, answer } = await req.json();


  //const question = questionBank[questionId];
  if (!questionId || !(questionId in questionBank)) {
    return NextResponse.json({ error: "Invalid question ID" }, { status: 400 });
  }
  
  const correctAnswer = questionBank[questionId as QuestionId].correctAnswer;
  const isCorrect = correctAnswer === answer;
  
  return NextResponse.json({ correct: isCorrect });
}