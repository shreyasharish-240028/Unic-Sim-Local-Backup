'use client';

import { on } from 'events';
import { useEffect, useState, useRef } from 'react';

type MusicInterludeProps = {
  onContinue: () => void;
  audioSrc: string;
};

export default function MusicInterlude({ onContinue, audioSrc }: MusicInterludeProps) {
  const [secondsLeft, setSecondsLeft] = useState(15);
  const [isDone, setIsDone] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);


  useEffect(() => {
    // Start music
    if (audioRef.current) {
      audioRef.current.play().catch((e) => {
        console.warn('Audio playback failed:', e);
      });
    }

    // Countdown logic
    const interval = setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsDone(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center p-6 text-center space-y-4">
      <h2 className="text-xl font-semibold">Music Interlude</h2>
      <p className="text-gray-600">Relax for a moment while the music plays.</p>

      <div className="text-4xl font-bold text-blue-600">
        {secondsLeft}s
      </div>

      <audio ref={audioRef} src={audioSrc} preload="auto" />

      {isDone && (
        <button
          onClick={onContinue}
          className="mt-4 bg-black text-white px-6 py-2 rounded-lg border border-transparent hover:border-black hover:border-1 hover:bg-white hover:text-black transition cursor-pointer"

        >
          Continue
        </button>
      )}
    </div>
  );
}
