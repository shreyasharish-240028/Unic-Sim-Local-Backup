"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function OctIntro() {
  const router = useRouter();

  return (
    <main className="flex flex-col items-center justify-center min-h-screen px-6 py-12 bg-white text-gray-800">
      <div className="max-w-2xl space-y-6">
        <h1 className="text-3xl font-bold text-center text-gray-900">
          Behavioral Measurement Task (3/3)
        </h1>

        <p className="text-lg leading-relaxed text-justify">
          In this task, you will be asked several factual questions (e.g., numeric facts). For each question, please provide a lower bound and an upper bound that you believe the true answer lies between. Your goal is to make this interval as narrow as possible while still having the true answer fall inside your range most of the time. There is no penalty for wider ranges.
        </p>

        <p className="text-lg leading-relaxed text-justify">
          Click &quot;Continue&quot; when you&apos;re ready to begin.
        </p>

        <div className="flex justify-center pt-4">
          <Button onClick={() => router.push("/oct")} className="px-6 py-2 text-lg">
            Continue
          </Button>
        </div>
      </div>
    </main>
  );
}
