import { Link } from "react-router";

import { formatMoney } from "../utils/format";

const SAMPLE_ENTRIES = [
  { name: "Netflix", amount: "649.00" },
  { name: "Spotify", amount: "119.00" },
  { name: "Domain (billed yearly)", amount: "100.00" },
];

function LedgerPreview() {
  return (
    <figure className="w-full max-w-sm">
      <div className="border border-rule bg-sheet p-5">
        <table className="w-full text-left">
          <caption className="sr-only">Sample monthly entries</caption>
          <thead>
            <tr className="border-b-2 border-ink text-sm text-pencil">
              <th scope="col" className="pb-2 font-medium">
                Particulars
              </th>
              <th scope="col" className="pb-2 text-right font-medium">
                Per month
              </th>
            </tr>
          </thead>
          <tbody>
            {SAMPLE_ENTRIES.map((entry) => (
              <tr key={entry.name} className="border-b border-rule">
                <th scope="row" className="py-3 pr-4 font-medium">
                  {entry.name}
                </th>
                <td className="figure py-3 text-right">
                  {formatMoney(entry.amount)}
                </td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-b-[3px] border-double border-ink">
              <th scope="row" className="py-3 font-semibold">
                Total
              </th>
              <td className="figure py-3 text-right font-semibold">
                {formatMoney("868.00")}
              </td>
            </tr>
          </tfoot>
        </table>
      </div>
      <figcaption className="mt-3 text-sm text-pencil">Sample entries</figcaption>
    </figure>
  );
}

export default function AuthLayout({ title, subtitle, children, footer }) {
  return (
    <main className="grid min-h-screen md:grid-cols-2">
      <aside className="ruled-paper hidden border-r-[3px] border-double border-stamp md:flex md:flex-col md:justify-between md:px-12 md:py-10">
        <Link to="/" className="font-display text-2xl font-bold">
          SubTrack
        </Link>
        <LedgerPreview />
        <p className="max-w-xs text-pencil">
          Add what you pay for once. SubTrack totals it per month and per year.
        </p>
      </aside>

      <section className="flex items-center px-6 py-12 md:px-16">
        <div className="w-full max-w-sm">
          <p className="font-display text-2xl font-bold md:hidden">SubTrack</p>
          <h1 className="mt-8 font-display text-3xl font-semibold md:mt-0">
            {title}
          </h1>
          {subtitle && <p className="mt-2 text-pencil">{subtitle}</p>}
          <div className="mt-8">{children}</div>
          <p className="mt-8 text-sm text-pencil">{footer}</p>
        </div>
      </section>
    </main>
  );
}