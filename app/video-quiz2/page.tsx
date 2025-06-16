import Video from "next-video";
import vid2 from "@/videos/vid2.mp4";

export default function VidQuiz(){
    return(
        <div className="max-w-3xl mx-auto pb-16 px-4">
            <h2 className="text-left text-2xl font-semibold mb-4">
                Understanding the Startup Environment
            </h2>
            <Video src={vid2}/>
        </div>
    );
}