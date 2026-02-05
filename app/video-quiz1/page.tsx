"use client";

import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import Video from "next-video";
import vid1 from "@/videos/Video 1.mp4";

type SubtitleLine = {
    start: number;
    end: number;
    text: string;
};

export default function VidQuiz(){
    const router = useRouter();
    const [transcript, setTranscript] = useState<SubtitleLine[]>([]);
    const[currentTime, setCurrentTime] = useState<number>(0);
    //const videoRef = useRef<HTMLVideoElement | null>(null);
    const videoWrapperRef = useRef<HTMLDivElement | null>(null);   //1111
    const [videoEl, setVideoEl] = useState<HTMLVideoElement | null>(null); //2222

    const [showQuestion, setShowQuestion] = useState(false);
    const [questionId, setQuestionId] = useState<string>("");
    const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
    const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
    const [canContinue, setCanContinue] = useState(false);
    const [question, setQuestion] = useState<string>("");
    const [mcqOptions, setMcqOptions] = useState<{value: string; label: string}[]>([]);


    const handleVideoEnd = () => setShowQuestion(true);

    // const isActive = (line: SubtitleLine) =>
    //     currentTime >= line.start - 0.1 && currentTime <= line.end + 0.1;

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
        //const video = videoRef.current;
        if (videoEl) {
            videoEl.currentTime = 0;
            videoEl.play();
        }
    };


    useEffect(() => {
        async function fetchTranscript() {
           try {
            const res = await fetch("/transcripts/vid1.json");
            if (!res.ok) throw new Error("Unable to load Transcript");
            const data: SubtitleLine[] = await res.json();
            setTranscript(data);
           } catch (err){
            console.error("Error generating transcript JSON:", err);
           }
        }

        fetchTranscript();
    }, []);

    useEffect(() => {
        if (videoWrapperRef.current){
            const video = videoWrapperRef.current.querySelector("video");
            if (video) setVideoEl(video);
        }

    }, []);
    useEffect(() => {
        if (!videoEl) return;
        const handleTimeUpdate = () =>{
            setCurrentTime(videoEl.currentTime);
            console.log("Current time:", videoEl.currentTime);
        };
        videoEl.addEventListener("timeupdate", handleTimeUpdate);
        return () => videoEl.removeEventListener("timeupdate", handleTimeUpdate);
    }, [videoEl]);

    useEffect(() => {
        const activeLine = document.querySelector(".current-line");
        if (activeLine) {
            activeLine.scrollIntoView({behavior: "smooth", block: "center"});
        }
    }, [currentTime]);

    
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
                    Welcome to UnicSim (Video Module 1)
                </h2>
                <div className="flex-1" ref={videoWrapperRef}>
                    <Video src={vid1} onEnded ={handleVideoEnd} className="w-full h-full"/>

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
{/*TRANSCRIPT PANEL*/}
            <div className="lg:w-1/3 w-full bg-indigo-100 dark:bg-gray-800 rounded-xl p-4 overflow-y-auto h-full lg:mt-12">
                <h2 className="text-xl font-semibold mb-3 text-gray-900 dark:text-white">
                    Transcript
                </h2>
                <div className="space-y-2 text-sm">
                    {transcript.length === 0 &&(
                        <p className="text-grey-350 italic text-center"> Loading Transcript...</p>
                    )}

                    {transcript.map((line, index) => (
                        <p
                            key = {index}
                            className= "text-lg text-grey-900" 
                            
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
                                Incorrect, Please review the video and try again!!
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