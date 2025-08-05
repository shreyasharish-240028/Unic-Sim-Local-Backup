"use client";

import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { Button } from "@/components/ui/button";
import { useRouter } from "next/navigation";
import MusicInterlude from "../components/music-interlude";
import RequireAuth from "../components/require-auth";

const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || "http://157.173.204.144:5001/api";

function CRTContent() {
  const [questions, setQuestions] = useState<string[]>([]);
  const [options, setOptions] = useState<string[][]>([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [userAnswers, setUserAnswers] = useState<string[]>([]);
  const [quizCompleted, setQuizCompleted] = useState<boolean | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showInterlude, setShowInterlude] = useState(false);
  const router = useRouter();
  const hasLoaded = useRef(false);

  useEffect(() => {
    async function fetchQuestions() {
      try {
        const qRes = await axios.get(`${serverUrl}/crt-questions`);
        setQuestions(qRes.data.questions);
        setOptions(qRes.data.options);
        setUserAnswers(Array(qRes.data.questions.length).fill(""));
      } catch (error) {
        console.error("Error fetching CRT questions:", error);
      }
    }

    fetchQuestions();

    axios
      .get(`${serverUrl}/quiz-status/crt`, { withCredentials: true })
      .then((res) => {
        if (res.data.completed) {
          // If already completed, go to the next page
          router.push('/oct');
        } else {
          setQuizCompleted(false);
          const savedAnswers = localStorage.getItem("crt_userAnswers");
          const savedQuestion = localStorage.getItem("crt_currentQuestion");

          if (savedAnswers) setUserAnswers(JSON.parse(savedAnswers));
          if (savedQuestion) setCurrentQuestion(parseInt(savedQuestion, 10));
        }
        hasLoaded.current = true;
      })
      .catch((err) => {
        console.error("Error checking quiz status:", err);
        setQuizCompleted(false);
        hasLoaded.current = true;
      });
  }, [router]);

  useEffect(() => {
    if (hasLoaded.current && !quizCompleted) {
      localStorage.setItem("crt_userAnswers", JSON.stringify(userAnswers));
      localStorage.setItem("crt_currentQuestion", currentQuestion.toString());
    }
  }, [userAnswers, currentQuestion, quizCompleted]);

  const handleChange = (answer: string) => {
    const updatedAnswers = [...userAnswers];
    updatedAnswers[currentQuestion] = answer;
    setUserAnswers(updatedAnswers);
  };

  const handleNext = () => {
    if (!userAnswers[currentQuestion].trim()) {
      alert("Please select an answer before proceeding.");
      return;
    }
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    try {
      setIsSubmitting(true);
      await axios.post(
        `${serverUrl}/crt`,
        { answers: userAnswers },
        { withCredentials: true }
      );

      localStorage.removeItem("crt_userAnswers");
      localStorage.removeItem("crt_currentQuestion");
      setShowInterlude(true);

    } catch (error) {
      console.error("Error submitting quiz:", error);
      alert("An error occurred while submitting your answers.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (showInterlude) {
    return (
      <MusicInterlude
        audioSrc="/music/interlude.mp3"
        onContinue={() => router.push('/oct-intro')}
      />
    );
  }

  if (quizCompleted === null || questions.length === 0)
    return <p className="text-center mt-10 text-black dark:text-white">Loading...</p>;


  return (
    <div className="min-h-screen bg-white text-black dark:bg-black dark:text-white flex flex-col items-center pt-12 px-4">
      <div className="w-full max-w-xl flex flex-col items-center mb-8">
        {/* <h1 className="text-2xl font-bold mb-2 text-center">Cognitive Reflection Test</h1> */}
        <p className="text-base text-center text-gray-700 dark:text-gray-300">The purpose of this test is to measure cognitive impulsiveness and deliberation.</p>
      </div>
      <div className="w-full max-w-xl space-y-6 border border-gray-300 dark:border-gray-700 rounded-2xl p-6 bg-white dark:bg-neutral-900 shadow-xl">
        <div>
          <h2 className="text-xl font-semibold mb-2">
            Question {currentQuestion + 1} of {questions.length}
          </h2>
          <p className="text-base leading-relaxed">
            {questions[currentQuestion]}
          </p>
        </div>

        <div className="space-y-2">
          {options[currentQuestion]?.map((option, idx) => (
            <label key={idx} className="flex items-center space-x-2 cursor-pointer">
              <input
                type="radio"
                name={`question_${currentQuestion}`}
                value={option}
                checked={userAnswers[currentQuestion] === option}
                onChange={() => handleChange(option)}
                disabled={isSubmitting}
                className="form-radio h-4 w-4 accent-black dark:accent-white "
              />
              <span className="text-sm">{option}</span>
            </label>
          ))}
        </div>

        <div className="flex justify-end">
          <Button
            onClick={handleNext}
            disabled={isSubmitting}
            className="bg-black text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200 transition-colors cursor-pointer"
          >
            {currentQuestion === questions.length - 1 ? "Submit" : "Next"}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function CRT() {
  return (
    <RequireAuth>
      <CRTContent />
    </RequireAuth>
  );
}