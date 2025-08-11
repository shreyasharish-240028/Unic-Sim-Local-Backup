"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function CrtIntro() {
  const router = useRouter();

  return (
    <main className="flex flex-col items-center justify-center min-h-screen px-6 py-12 bg-white text-gray-800">
      <div className="max-w-2xl space-y-6">
        <h1 className="text-3xl font-bold text-center text-gray-900">
          Behavioral Measurement Task (2/3)
        </h1>

        <p className="text-lg leading-relaxed text-justify">
          You will be asked to solve three short questions. Please read each question carefully and provide the first answer that comes to mind. You may change your answer if you think further and believe a different answer is correct. There is no time limit.
        </p>

        <p className="text-lg leading-relaxed text-justify">
          Click &quot;Continue&quot; when you&apos;re ready to begin.
        </p>

        <div className="flex justify-center pt-4">
          <Button onClick={() => router.push("/crt")} className="px-6 py-2 text-lg">
            Continue
          </Button>
        </div>
      </div>
    </main>
  );
}
