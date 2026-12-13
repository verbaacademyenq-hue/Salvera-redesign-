"use client";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (<main className="mx-auto max-w-3xl px-5 py-12"><h1 className="text-3xl">Something went wrong</h1>
    <p className="mt-3">The page could not be loaded. Try again, or go back and repeat the action.</p>
    <button onClick={reset} className="btn btn-primary mt-4">Try again</button></main>);
}
