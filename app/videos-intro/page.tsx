"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function VideosIntro() {
  const router = useRouter();

  return (
    <main className="flex flex-col items-center justify-center min-h-screen px-6 py-12 bg-white text-gray-800">
      <div className="w-4/5 max-w-screen-lg space-y-6">
        <p className="text-2xl font-semibold tracking-wide p-6 leading-relaxed text-justify">
          In the next part, we will describe the experiment, and you will watch five tutorial videos explaining the experiment environment. After you finish watching the videos, you will be asked a few questions to ensure that you understand the experiment and its procedures.
        </p>

        <p className="text-xl font-semibold leading-relaxed text-center">
          When you are ready, click &quot;Next&quot; to continue.
        </p>

        <div className="flex justify-center pt-4">
          <Button onClick={() => router.push("/video-quiz1")} className="px-6 py-2 text-lg">
            Next
          </Button>
        </div>
      </div>
    </main>
  );
}