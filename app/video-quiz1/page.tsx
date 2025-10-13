"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Video from "next-video";
import vid1 from "@/videos/Video 1.mp4";
import { parse } from "subtitle";

type SubtitleLine = {
    start: number;
    end: number;
    text: string;
};

export default function VidQuiz(){
    const router = useRouter();
    const [transcript, setTranscript] = useState<SubtitleLine[]>([]);
    const[currentTime, setCurrentTime] = useState<number>(0);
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
        const res = await fetch ("/api/verify-answer",{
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

    const handleNext = () =>
        router.push("/video-quiz2");

    const handleReplay = () => {
        setShowQuestion(false);
        setSelectedAnswer(null);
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
        async function fetchTranscript() {
            try {
                const res = await fetch("/transcripts/vid1.srt");
                const srt = await res.text();

                const parsed = parse(srt) as {
                    type: "cue";
                    data: {
                        start: number;
                        end: number;
                        text: string;
                    };
                }[];                          // parsed is an array of cue objects

                if (Array.isArray(parsed)) {
                    const cues = parsed
                        .filter((item) => item.type === "cue")
                        .map((item) => ({
                            start: item.data.start / 1000,
                            end: item.data.end / 1000,
                            text: item.data.text.replace(/<[^>]+>/g, ""),
                        })) as SubtitleLine[];

                    setTranscript(cues);
                } else {
                    console.error("Parsed result is not an array:", parsed);
                    }
            } catch (err) {
                    console.error("Failed to fetch or parse subtitles:", err);
                }
        }

        fetchTranscript();
    }, []);

    useEffect(() => {
        const video = videoRef.current;
        if (!video) return;
        const handleTimeUpdate = () => {
            setCurrentTime(video.currentTime);
        };
        video.addEventListener("timeupdate", handleTimeUpdate)
        return () => {
            video.removeEventListener("timeupdate", handleTimeUpdate);
        };
    }, []);
    
    useEffect(() => {
        if (!showQuestion) return;
        async function fetchQuestion() {
            try{
                const id = "vid1-q1";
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
        <div className = "flex flex-col lg:flex-row max-w-7xl mx-auto p-4 space-y-6 lg:space-y-0 lg:space-x-6 lg:h-[500px]">
            
            <div className="lg:w-2/3 w-full h-full flex flex-col">
                <h2 className="text-2xl font-semibold mb-4 text-left">
                    Welcome to FlexTech (Video Module 1)
                </h2>
                <div className="flex-1">
                    <Video ref = {videoRef} src={vid1} onEnded ={handleVideoEnd} className="w-full h-full"/>


                    {/*SKIP BUTTON REMOVE BEFORE FINAL DEPLOY*/}
                    <div className="mt-4">
                        <button onClick= {() => router.push("/sandbox")}
                        className = "bg-teal-500 hover:bg-teal-900 dark:bg-slate-200 hover:bg-slate-700 text-white dark:text-black font-semibold px-4 py-2 rounded shadow-md transition-colors"
                        >
                            Skip to Sandbox
                        </button>
                    </div>
                </div>
            </div>

            <div className="lg:w-1/3 w-full bg-indigo-100 dark:bg-gray-800 rounded-xl p-4 overflow-y-auto h-full lg:mt-12">
                <h2 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white">
                    Transcript
                </h2>
                <div className="space-y-2 text-sm">
                    {transcript.map((line, index) => (
                        <p
                            key = {index}
                            className={`text-sm ${
                                currentTime >= line.start && currentTime <= line.end
                                    ? "bg-blue-100 dark:bg-blue-900 font-semibold text-blue-800 dark:text-blue-200"
                                    : "text-gray-900 dark:text-gray-300"
                            }`}
                        >
                            {line.text}
                        </p>
                    ))}
                </div>
            </div>

            {showQuestion &&(
                <div className ="fixed inset-0 backdrop-blur-sm bg-black/20 flex items-center justify-center z-50">
                    <div className ="bg-white dark:bg-gray-900 dark:text-white rounded-xl p-6 max-w-md w-full shadow-lg">
                        <h3 className ="text-lg font-semibold mb-4">Question:</h3>
                        <p className ="font-semibold mb-4">{question}</p>

                        <div className ="space-y-2 mb-4">
                            {mcqOptions.map(({value, label}) => (
                                <label className ="block text-gray-900 dark:text-gray-200" key = {value}>
                                    <input
                                        type = "radio"
                                        name = "question"
                                        value = {label} //SUBMIT LABEL FOR MCQ SHUFFLE//
                                        onChange={(e) => setSelectedAnswer(e.target.value)}
                                        className = "mr-2"
                                        checked ={selectedAnswer === label}
                                    />
                                    {label}
                                </label>))
                            }
                        </div>
                        {/*ERROR MESSAGE*/}
                        {isCorrect === false && (
                            <p className="text-red-600 dark:text-red-400 mb-2">
                                Incorrect. Please review the video and try again!
                            </p>
                        )}
                        {/*BUTTONS*/}
                        <div className="flex justify-end space-x-3">
                            <button
                                onClick = {handleReplay}
                                className = "bg-black text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200 transition-colors cursor-pointer px-4 py-2 rounded"
                                >
                                    Replay Video
                                </button>
                            <button
                                onClick={handleSubmit}
                                className="bg-black text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200 transition-colors cursor-pointer px-4 py-2 rounded"
                            >
                                Submit
                            </button>

                            <button
                                onClick={handleNext}
                                disabled ={!canContinue}
                                className={`px-4 py-2 rounded transition-colors ${
                                    canContinue
                                        ? "bg-black text-white hover:bg-gray-800 dark:bg-white dark:text-black dark:hover:bg-gray-200 cursor-pointer"
                                        : "bg-gray-300 text-gray-500 cursor-not-allowed"
                                }`}
                            >
                                Next Video
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}