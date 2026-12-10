import { Link } from "react-router";

export default function NotFound() {
  return (
    <main className="mx-auto max-w-xl px-5 py-16">
      <div className="border-l-[3px] border-double border-stamp pl-6">
        <h1 className="font-display text-3xl font-semibold">
          That page isn't here.
        </h1>
        <Link to="/" className="btn btn-primary mt-5">
          Back to your dashboard
        </Link>
      </div>
    </main>
  );
}