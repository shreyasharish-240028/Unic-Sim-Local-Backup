"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import axios from "axios";



const serverUrl = process.env.NEXT_PUBLIC_SERVER_URL || "http://157.173.204.144:5001/api";

export default function ExperimentIntroPage() {
  const [isRestarting, setIsRestarting] = useState(false); // FOR TESTING ONLY
  const router = useRouter();

  // const handleStartExperiment = () => {
  //   router.push("/experiment");
  // };

  const handleRestart = async () => {
    setIsRestarting(true);
    try {
      console.log('Attempting to call delete-user-data API...');
      console.log('Server URL:', serverUrl);
      
      // Call the delete_user_data API
      const response = await axios.delete(`${serverUrl}/experiment/delete-user-data`, {
        withCredentials: true,
      });
      
      console.log('API call successful:', response.data);

      // Reset localStorage variables
      if (typeof window !== 'undefined') {
        localStorage.setItem('experiment-current-round', '1');
        localStorage.setItem('experiment-current-stage', 'signal-selection');
        console.log('LocalStorage reset complete');
      }

      // Redirect to experiment page
      router.push('/experiment');
    } catch (error: unknown) {
      console.error('Error restarting experiment:', error);
      
      if (axios.isAxiosError(error)) {
        console.error('Axios error details:', {
          message: error.message,
          status: error.response?.status,
          statusText: error.response?.statusText,
          data: error.response?.data,
          config: {
            url: error.config?.url,
            method: error.config?.method,
            headers: error.config?.headers
          }
        });
        
        if (error.response) {
          // Server responded with error status
          alert(`Server error: ${error.response.status} - ${error.response.data?.error || error.message}`);
        } else if (error.request) {
          // Request was made but no response received
          alert('Network error: No response from server. Please check your connection.');
        } else {
          // Something else happened
          alert(`Request error: ${error.message}`);
        }
      } else {
        alert('Failed to restart experiment. Please try again.');
      }
    } finally {
      setIsRestarting(false);
    }
  };
  // END FOR TESTING ONLY

  return (
    <main className="min-h-screen flex flex-col items-center bg-gradient-to-b from-white to-gray-100 dark:from-black dark:to-gray-900 p-4">
      <div className="w-full flex flex-col items-center pt-50">
        <div className="text-center space-y-8 max-w-4xl">
          <h1 className="flex flex-col items-center justify-center">
            <span className="bg-black text-white px-4 py-2 rounded text-4xl md:text-5xl font-extrabold dark:bg-white dark:text-black">Entrepreneurial Task</span>
          </h1>
          
          <div className="space-y-6 text-xl text-gray-700 dark:text-gray-300">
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
            {/* <button 
              onClick={handleStartExperiment}
              className="mt-4 bg-black text-white px-6 py-2 rounded-lg border border-transparent hover:border-black hover:border-1 hover:bg-white hover:text-black transition cursor-pointer"
            >
              Start
            </button> */}
              {/* FOR TESTING ONLY */}
          <div className="text-center space-y-4">
            <div className="flex justify-center space-x-4">
              <button
                onClick={handleRestart}
                disabled={isRestarting}
                className="px-6 py-3 bg-black dark:bg-red-600 text-white dark:text-white rounded-lg hover:bg-gray-800 dark:hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isRestarting ? "Starting..." : "Start / Restart Experiment"}
              </button>
            </div>
            {isRestarting && (
              <p className="text-sm text-gray-600 dark:text-gray-400">
                Clearing all data and resetting experiment...
              </p>
            )}
            {/* END FOR TESTING ONLY */}
          </div>
          </div>
        </div>
      </div>
    </main>
  );
} 