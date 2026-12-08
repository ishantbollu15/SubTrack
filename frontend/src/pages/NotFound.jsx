import { Link } from "react-router";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-bold text-slate-900">Page not found</h1>
      <Link to="/" className="mt-3 inline-block text-blue-600 hover:underline">
        Back to home
      </Link>
    </main>
  );
}