"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Video from "next-video";
import vid1 from "@/videos/vid2.mp4";

export default function VidQuiz(){
    const router = useRouter();

    const videoRef = useRef<HTMLVideoElement | null>(null);

    const [showQuestion, setShowQuestion] = useState(false);
    const [questionId, setQuestionId] = useState<string>("");
    const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
    const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
    const [canContinue, setCanContinue] = useState(false);
    const [question, setQuestion] = useState<string>("");
    const [mcqOptions, setMcqOptions] = useState<{value: string; label: string}[]>([]);

    const handleVideoEnd = () => setShowQuestion(true);

    const handleSubmit = async () => {
        if (!selectedAnswer) return;

        const res = await fetch("/api/verify-answer",{
            method: "POST",
            headers: {"Content-Type": "application/json"},
            body: JSON.stringify({
                questionId,
                answer: selectedAnswer,
            }),
        });

        const data = await res.json();
        setIsCorrect(data.correct);
        setCanContinue(data.correct);
    };

    const handleNext = () => router.push("/video-quiz3");

    const handleReplay = () => {
        setShowQuestion(false);
        setSelectedAnswer(null);
        setIsCorrect(null);
        setCanContinue(false);

        const video = videoRef.current;
        if (video) {
            video.currentTime = 0;
            video.play();
        }
    };

    useEffect(() => {
        if (!showQuestion) return;

        async function fetchQuestion() {
            try{
                const id = "vid2-q1";
                setQuestionId(id);

                const res = await fetch(`/api/get-question?questionId=${id}`);
                const data = await res.json();

                setQuestion(data.question);
                setMcqOptions(data.options);
            }catch (err){
                console.error("Question generation failed:", err);
            }
        }

        fetchQuestion();
    }, [showQuestion]);

    return(
        <div className="w-screen h-screen overflow-hidden bg-black">

            <div className="w-full h-full flex items-center justify-center">
                <Video
                    ref={videoRef}
                    src={vid1}
                    onEnded={handleVideoEnd}
                    className="w-full h-full object-contain"
                />
            </div>

            {showQuestion &&(
                <div className="fixed inset-0 backdrop-blur-sm bg-black/40 flex items-center justify-center z-50">
                    
                    <div className="bg-white dark:bg-gray-900 dark:text-white rounded-xl p-6 max-w-md w-full shadow-lg">
                        
                        <h3 className="text-lg font-semibold mb-4">Question:</h3>
                        <p className="font-semibold mb-4">{question}</p>

                        <div className="space-y-2 mb-4">
                            {mcqOptions.map(({value, label}) => (
                                <label key={value} className="block">
                                    <input
                                        type="radio"
                                        name="question"
                                        value={label}
                                        onChange={(e) => setSelectedAnswer(e.target.value)}
                                        className="mr-2"
                                    />
                                    {label}
                                </label>
                            ))}
                        </div>

                        {isCorrect === false && (
                            <p className="text-red-500 mb-2">
                                Incorrect. Please review the video.
                            </p>
                        )}

                        <div className="flex justify-end space-x-3">
                            <button onClick={handleReplay}>Replay</button>
                            <button onClick={handleSubmit}>Submit</button>
                            <button onClick={handleNext} disabled={!canContinue}>
                                Next
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}