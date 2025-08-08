"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function RiskAversionIntro() {
  const router = useRouter();

  return (
    <main className="flex flex-col items-center justify-center min-h-screen px-6 py-12 bg-white text-gray-800">
      <div className="max-w-2xl space-y-6">
        <h1 className="text-3xl font-bold text-center text-gray-900">
          Behavioral Measurement Task (1/3)
        </h1>

        <p className="text-lg leading-relaxed text-justify">
          In this task, you will make a series of choices between two options (A and B). Each option is a lottery with specified probabilities and payoffs. For each of the 10 rows, please choose the option you prefer. You may select A for some rows and B for others. At the end, one row will be randomly selected and played for real payment to ensure your decisions reflect your true preferences.
        </p>

        <p className="text-lg leading-relaxed text-justify">
          Click &quot;Continue&quot; when you&apos;re ready to begin.
        </p>

        <div className="flex justify-center pt-4">
          <Button onClick={() => router.push("/risk-aversion")} className="px-6 py-2 text-lg">
            Continue
          </Button>
        </div>
      </div>
    </main>
  );
}
