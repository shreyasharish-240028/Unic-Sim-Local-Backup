'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

interface ExperimentTransitionProps {
  onBegin?: () => void;
  audioSrc: string;
}

export default function ExperimentTransition({ onBegin, audioSrc }: ExperimentTransitionProps) {
  const [secondsLeft, setSecondsLeft] = useState(300); // 5 minutes
  const audioRef = useRef<HTMLAudioElement>(null);
  const router = useRouter();

  // Loop music
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.loop = true;
      audioRef.current.play().catch(() => {});
    }
  }, [audioSrc]);

  // Visual timer
  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const minutes = Math.floor(secondsLeft / 60);
  const seconds = secondsLeft % 60;

  const handleBegin = () => {
    if (onBegin) onBegin();
    router.push('/experiment/intro');
  };

  return (
    <div className="flex flex-col items-center justify-center p-6 text-center space-y-4">
      <h2 className="text-xl font-semibold">Music Interlude</h2>
      <p className="text-gray-600">Relax for a moment while the music plays. You may begin the experiment at any time.</p>
      <div className="text-4xl font-bold text-blue-600">
        {minutes}:{seconds.toString().padStart(2, '0')}
      </div>
      <audio ref={audioRef} src={audioSrc} preload="auto" loop />
      <button
        onClick={handleBegin}
        className="mt-4 
             bg-black text-white 
             dark:bg-white dark:text-black 
             px-6 py-2 rounded-lg 
             border border-transparent 
             hover:bg-white hover:text-black hover:border-black 
             dark:hover:bg-black dark:hover:text-white dark:hover:border-white 
             transition-colors duration-200 cursor-pointer"

      >
        Begin Experiment
      </button>
    </div>
  );
}
