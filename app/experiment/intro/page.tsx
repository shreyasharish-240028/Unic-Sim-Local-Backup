"use client";

import { useRouter } from "next/navigation";

export default function ExperimentIntroPage() {
  const router = useRouter();

  const handleStartExperiment = () => {
    router.push("/experiment");
  };

  return (
    <main className="min-h-screen flex flex-col items-center bg-gradient-to-b from-white to-gray-100 dark:from-black dark:to-gray-900 p-4">
      <div className="w-full flex flex-col items-center pt-50">
        <div className="text-center space-y-8 max-w-4xl">
          <h1 className="flex flex-col items-center justify-center">
            <span className="bg-black text-white px-4 py-2 rounded text-4xl md:text-5xl font-extrabold dark:bg-white dark:text-black">Entrepreneurial Task</span>
          </h1>
          
          <div className="space-y-6 text-lg text-gray-700 dark:text-gray-300">
            <p className="text-xl font-medium">
              You are about to begin the main entrepreneurial task.
            </p>
            
            <div className="space-y-3 text-left max-w-2xl mx-auto">
              <ul className="list-disc list-outside pl-2 space-y-2 text-gray-700 dark:text-gray-300">
                <li className="text-indent-[-1.5rem] pl-[1.5rem]">
                  <strong>Your final payment</strong> depends on how well your startup performs.
                </li>
                <li className="text-indent-[-1.5rem] pl-[1.5rem]">
                  The <strong>best-performing entrepreneurs</strong> will receive the highest rewards.
                </li>
                <li className="text-indent-[-1.5rem] pl-[1.5rem]">
                  Approach each decision as if you were running a <strong>real business</strong>—every choice you make will impact your success.
                </li>
              </ul>
            </div>


            <p className="text-lg font-medium text-gray-800 dark:text-gray-200">
              When you&apos;re ready, click <strong>Start</strong> to begin leading your virtual startup to success.
            </p>
          </div>

          <div className="flex justify-center mt-8">
            <button 
              onClick={handleStartExperiment}
              className="mt-4 bg-black text-white px-6 py-2 rounded-lg border border-transparent hover:border-black hover:border-1 hover:bg-white hover:text-black transition cursor-pointer"
            >
              Start
            </button>
          </div>
        </div>
      </div>
    </main>
  );
} 