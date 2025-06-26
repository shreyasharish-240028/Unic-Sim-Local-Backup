import Link from 'next/link';

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center bg-gradient-to-b from-white to-gray-100 dark:from-black dark:to-gray-900 p-4">
      <div className="w-full flex flex-col items-center pt-50">
        <div className="text-center space-y-8">
          <h1 className="flex flex-col items-center justify-center">
            <span className="bg-black text-white px-4 py-2 rounded text-5xl md:text-6xl font-extrabold mb-2 dark:bg-white dark:text-black">Entrepreneurship</span>
            <span className="text-black text-7xl md:text-5xl font-extrabold dark:text-white">Simulation</span>
          </h1>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mt-8">
            <Link href="/signup">
              <button className="bg-black text-white px-8 py-3 rounded-lg font-semibold text-sm shadow hover:bg-gray-800 transition dark:bg-white dark:text-black dark:hover:bg-gray-200">Sign Up</button>
            </Link>
            <Link href="/login">
              <button className="bg-white text-black border border-black px-8 py-3 rounded-lg font-semibold text-sm shadow hover:bg-gray-100 transition dark:bg-black dark:text-white dark:border-white dark:hover:bg-gray-900">Login</button>
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
