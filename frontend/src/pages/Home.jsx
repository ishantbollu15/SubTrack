import { useQuery } from "@tanstack/react-query";

import api from "../api/client";
import { formatMoney } from "../utils/format";

export default function Home() {
  const { data, isPending, isError, error } = useQuery({
    queryKey: ["health"],
    queryFn: async () => (await api.get("/health")).data,
  });

  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-3xl font-bold text-slate-900">SubTrack</h1>
      <p className="mt-1 text-slate-600">Frontend setup check</p>

      <div className="mt-6 rounded-lg border border-slate-200 p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          API connection
        </h2>
        {isPending && <p className="mt-2 text-slate-600">Checking…</p>}
        {isError && (
          <p className="mt-2 text-red-600">Cannot reach API: {error.message}</p>
        )}
        {data && (
          <p className="mt-2 text-green-700">API reachable: {data.status}</p>
        )}
      </div>

      <div className="mt-4 rounded-lg border border-slate-200 p-4">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Money formatting
        </h2>
        <p className="mt-2 text-slate-900">{formatMoney("649.00")}</p>
      </div>
    </main>
  );
}