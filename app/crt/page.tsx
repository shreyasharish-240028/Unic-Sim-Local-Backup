'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';

const questions = [
  "A bat and a ball cost $1.10 in total. The bat costs $1.00 more than the ball. How much does the ball cost?",
  "If it takes 5 machines 5 minutes to make 5 widgets, how long would it take 100 machines to make 100 widgets?",
  "In a lake, a patch of lily pads doubles in size every day. If it takes 48 days to cover the lake, how long to cover half?",
];

const correctAnswers = [
  "0.05",
  "5 minutes",
  "47 days",
];

const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://localhost:5000/api';

export default function CRT() {
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [userAnswers, setUserAnswers] = useState<string[]>(Array(questions.length).fill(''));
  const [quizCompleted, setQuizCompleted] = useState<boolean | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // Check if user already completed quiz
    axios
      .get(`${serverUrl}/crt-quiz-status`, { withCredentials: true })
      .then(res => setQuizCompleted(res.data.completed))
      .catch(err => console.error('Error checking quiz status:', err));
  }, []);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const updatedAnswers = [...userAnswers];
    updatedAnswers[currentQuestion] = e.target.value;
    setUserAnswers(updatedAnswers);
  };

  const handleNext = () => {
    if (!userAnswers[currentQuestion].trim()) {
      alert('Please enter an answer before proceeding.');
      return;
    }
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    if (userAnswers.some(answer => !answer.trim())) {
      alert('Please answer all questions before submitting.');
      return;
    }

    const correctCount = userAnswers.reduce((count, answer, index) => {
      return count + (answer.trim().toLowerCase() === correctAnswers[index].toLowerCase() ? 1 : 0);
    }, 0);

    alert(`Thank you for completing the CRT test. You got ${correctCount} out of ${questions.length} correct.`);

    try {
      setIsSubmitting(true);
      await axios.post(
        `${serverUrl}/crt`,
        { crt_answers: userAnswers },
        { withCredentials: true }
      );
      setQuizCompleted(true);
    } catch (error) {
      console.error('Error submitting quiz:', error);
      alert('An error occurred while submitting your answers.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (quizCompleted === null) return <p>Loading...</p>;
  if (quizCompleted) return <p>You have already completed the quiz. You cannot retake it.</p>;

  return (
    <div style={{ maxWidth: '600px', margin: 'auto' }}>
      <h2>Question {currentQuestion + 1} of {questions.length}</h2>
      <p>{questions[currentQuestion]}</p>
      <input
        type="text"
        value={userAnswers[currentQuestion]}
        onChange={handleChange}
        style={{ width: '100%', padding: '8px', fontSize: '16px' }}
        disabled={isSubmitting}
      />
      <button
        onClick={handleNext}
        style={{ marginTop: '20px', padding: '10px 20px' }}
        disabled={isSubmitting}
      >
        {currentQuestion === questions.length - 1 ? 'Submit' : 'Next'}
      </button>
    </div>
  );
}
