'use client';

import { useState, useEffect } from 'react';
import axios from 'axios';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import RequireAuth from '../components/require-auth';
import { useRouter } from 'next/navigation';

const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || 'http://157.173.204.144:5001/api';

interface OCTQuestion {
  id: number;
  question: string;
}

function OCTContent() {
  const [questions, setQuestions] = useState<OCTQuestion[]>([]);
  const [lowerBounds, setLowerBounds] = useState<string[]>([]);
  const [upperBounds, setUpperBounds] = useState<string[]>([]);
  const [quizCompleted, setQuizCompleted] = useState<boolean | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0); 
  const router = useRouter();

  useEffect(() => {
    const savedIndex = localStorage.getItem('oct_current_index');
    if (savedIndex) {
      setCurrentIndex(parseInt(savedIndex, 10));
    }
  }, []);

  // Save current index on change
  useEffect(() => {
    localStorage.setItem('oct_current_index', currentIndex.toString());
  }, [currentIndex]);

  useEffect(() => {
    axios
      .get(`${serverUrl}/quiz-status/oct`, { withCredentials: true })
      .then((res) => {
        setQuizCompleted(res.data.completed);
        // If quiz is already completed, redirect to next step
        if (res.data.completed) {
          router.push('/videos-intro');
        }
      })
      .catch((err) => {
        console.error('Error checking quiz status:', err);
      });
  }, [router]);

  useEffect(() => {
    if (quizCompleted === false) {
      axios
        .get(`${serverUrl}/oct_questions`, { withCredentials: true })
        .then((res) => {
          const q = res.data;
          setQuestions(q);
          
          const savedLower = localStorage.getItem('oct_lower');
          const savedUpper = localStorage.getItem('oct_upper');

          setLowerBounds(savedLower ? JSON.parse(savedLower) : Array(q.length).fill(''));
          setUpperBounds(savedUpper ? JSON.parse(savedUpper) : Array(q.length).fill(''));
        })
        .catch((err) => {
          console.error('Failed to load questions:', err);
        });
    }
  }, [quizCompleted]);

  // Save bounds on change
  useEffect(() => {
    localStorage.setItem('oct_lower', JSON.stringify(lowerBounds));
  }, [lowerBounds]);

  useEffect(() => {
    localStorage.setItem('oct_upper', JSON.stringify(upperBounds));
  }, [upperBounds]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    type: 'lower' | 'upper'
  ) => {
    const updated = type === 'lower' ? [...lowerBounds] : [...upperBounds];
    updated[currentIndex] = e.target.value;
    if (type === 'lower') {
      setLowerBounds(updated);
    } else {
      setUpperBounds(updated);
    }
  };

  const handleNext = () => {
    const lower = parseFloat(lowerBounds[currentIndex]);
    const upper = parseFloat(upperBounds[currentIndex]);

    if (!lowerBounds[currentIndex] || !upperBounds[currentIndex]) {
      alert('Please fill both bounds before continuing.');
      return;
    }

    if (isNaN(lower) || isNaN(upper)) {
      alert('Please enter valid numbers.');
      return;
    }

    if (lower > upper) {
      alert('Lower bound must be less than or equal to upper bound.');
      return;
    }

    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    } else {
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    const answers = questions.map((q, index) => ({
      question_id: q.id,
      lower_bound: parseFloat(lowerBounds[index]),
      upper_bound: parseFloat(upperBounds[index]),
    }));

    try {
      await axios.post(
        `${serverUrl}/overconfidence-ct`,
        { answers },
        { withCredentials: true }
      );
      setQuizCompleted(true);

      // Clear saved progress
      localStorage.removeItem('oct_lower');
      localStorage.removeItem('oct_upper');
      localStorage.removeItem('oct_current_index');
      
      // Redirect to video-quiz1
      router.push('/videos-intro');
    } catch (err) {
      console.error('Submission failed:', err);
      alert('There was an error submitting your answers.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (quizCompleted === null)
    return <p className="text-center mt-10">Checking quiz status...</p>;

  if (quizCompleted === true)
    return <p className="text-center mt-10">You have already completed this test. Redirecting to next step...</p>;

  if (questions.length === 0)
    return <p className="text-center mt-10">Loading questions...</p>;

  return (
    <div className="min-h-screen bg-white dark:bg-black text-black dark:text-white flex flex-col items-center pt-12 px-4">
      <div className="w-full max-w-xl flex flex-col items-center mb-8">
        {/* <h1 className="text-2xl font-bold mb-2 text-center">Overconfidence Calibration Task</h1> */}
        <p className="text-base text-center text-gray-700 dark:text-gray-300">Provide a range that you are 90% confident includes the true answer.</p>
      </div>
      <div className="w-full max-w-xl space-y-6 border border-gray-300 dark:border-gray-700 rounded-2xl p-6 bg-white dark:bg-neutral-900 shadow-xl">
        <div>
          <h2 className="text-xl font-semibold mb-2">
            Question {currentIndex + 1} of {questions.length}
          </h2>
          <p>{questions[currentIndex].question}</p>
        </div>

        <div className="flex flex-row space-x-4">
          <Input
            type="number"
            value={lowerBounds[currentIndex] ?? ''}
            onChange={(e) => handleChange(e, 'lower')}
            disabled={isSubmitting}
            placeholder="Lower bound"
            className="bg-gray-100 dark:bg-neutral-800"
          />

          <Input
            type="number"
            value={upperBounds[currentIndex] ?? ''}
            onChange={(e) => handleChange(e, 'upper')}
            disabled={isSubmitting}
            placeholder="Upper bound"
            className="bg-gray-100 dark:bg-neutral-800"
          />
        </div>
        

        <div className="flex justify-end pt-4">
          <Button
            onClick={handleNext}
            disabled={isSubmitting}
            className="bg-black text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200"
          >
            {currentIndex === questions.length - 1 ? 'Submit' : 'Next'}
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function OverconfidenceCT() {
  return (
    <RequireAuth>
      <OCTContent />
    </RequireAuth>
  );
}
