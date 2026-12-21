import { motion, useReducedMotion } from "motion/react";

import { fadeUp, stagger } from "../utils/motion";
import { currencyName, formatMoney } from "../utils/format";

export default function CategoryTable({
  currency,
  categories,
  monthlyTotal,
  yearlyTotal,
}) {
  const total = Number(yearlyTotal);
  const showShare = categories.length > 1;
  const shouldReduceMotion = useReducedMotion();

  return (
    <div
      role="region"
      aria-label={`Spending breakdown for ${currencyName(currency)}`}
      tabIndex={0}
      className="overflow-x-auto border border-rule bg-sheet focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink"
    >
      <table className="w-full min-w-[480px] text-left">
        <caption className="sr-only">
          Spending by category in {currencyName(currency)}
        </caption>

        <thead>
          <tr className="border-b-2 border-ink text-sm text-pencil">
            <th scope="col" className="px-4 py-3 font-medium">
              Category
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Per month
            </th>
            <th scope="col" className="px-4 py-3 text-right font-medium">
              Per year
            </th>
          </tr>
        </thead>

        <motion.tbody variants={stagger} initial="hidden" animate="show">
          {categories.map((c) => {
            const share =
              total > 0 ? (Number(c.yearly_cost) / total) * 100 : 0;

            return (
              <motion.tr
                key={c.category}
                variants={fadeUp}
                className="border-b border-rule"
                style={
                  showShare
                    ? {
                      backgroundImage: `linear-gradient(to right, rgb(29 39 72 / 0.08) ${share}%, transparent ${share}%)`,
                      backgroundSize: shouldReduceMotion
                        ? "100% 100%"
                        : undefined,
                    }
                    : undefined
                }
                initial={
                  shouldReduceMotion
                    ? false
                    : { backgroundSize: "0% 100%" }
                }
                animate={{
                  backgroundSize: "100% 100%",
                }}
                transition={
                  shouldReduceMotion
                    ? { duration: 0 }
                    : {
                      duration: 0.8,
                      delay: 0.2,
                      ease: [0.22, 1, 0.36, 1],
                    }
                }
              >
                <th scope="row" className="px-4 py-3 font-medium">
                  {c.category}
                </th>

                <td className="figure px-4 py-3 text-right">
                  {formatMoney(c.monthly_cost, currency)}
                </td>

                <td className="figure px-4 py-3 text-right text-pencil">
                  {formatMoney(c.yearly_cost, currency)}
                </td>
              </motion.tr>
            );
          })}
        </motion.tbody>

        <tfoot>
          <tr className="border-b-[3px] border-double border-ink">
            <th scope="row" className="px-4 py-3 font-semibold">
              Total
            </th>

            <td className="figure px-4 py-3 text-right font-semibold">
              {formatMoney(monthlyTotal, currency)}
            </td>

            <td className="figure px-4 py-3 text-right font-semibold">
              {formatMoney(yearlyTotal, currency)}
            </td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}