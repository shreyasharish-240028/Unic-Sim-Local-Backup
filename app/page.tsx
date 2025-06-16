import Link from 'next/link';

export default function Home() {
  return (
    <main className="p-4">
      <h1 className="text-2xl font-bold">Welcome</h1>
      <p className="mt-2">
        <Link className="text-blue-500 underline" href="/signup">Sign Up</Link> |{" "}
        <Link className="text-green-500 underline" href="/login">Login</Link> |{" "}
        <Link className="text-red-500 underline" href="/survey">Survey</Link> |{" "}
        <Link className="text-orange-500 underline" href="/risk-aversion">Risk Aversion</Link> |{" "}
        <Link className="text-indigo-700 underline" href="/video-quiz1">Tutorial</Link>
      </p>
    </main>
  );
}
