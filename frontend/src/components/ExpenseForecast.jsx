import {
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Area,
  AreaChart,
} from "recharts";

import { formatMoney } from "../utils/format";

function formatMonth(month) {
  const [year, monthNumber] = month.split("-").map(Number);

  return new Date(year, monthNumber - 1, 1).toLocaleDateString(
    "en-US",
    { month: "short", year: "2-digit" },
  );
}

function ForecastTooltip({ active, payload, label, currency }) {
  if (!active || !payload?.length) return null;

  return (
    <div className="border border-rule bg-sheet px-4 py-3 shadow-lg">
      <p className="text-xs font-medium uppercase tracking-wider text-pencil">
        {label}
      </p>

      <p className="mt-1 font-semibold text-ink">
        {formatMoney(payload[0].value, currency)}
      </p>
    </div>
  );
}

function ForecastInsight({ label, value, description }) {
  return (
    <div className="border border-rule bg-white/40 p-4 sm:p-5">
      <p className="text-xs font-medium uppercase tracking-wider text-pencil">
        {label}
      </p>

      <p className="mt-2 font-display text-xl font-semibold text-ink sm:text-2xl">
        {value}
      </p>

      <p className="mt-1 text-xs text-pencil">
        {description}
      </p>
    </div>
  );
}

function CurrencyForecast({ currency, months }) {
  const chartData = months.map((month) => {
    const currencyTotal = month.currencies.find(
      (item) => item.currency === currency,
    );

    return {
      month: formatMonth(month.month),
      total: Number(currencyTotal?.total ?? 0),
    };
  });

  const forecastTotal = chartData.reduce(
    (sum, month) => sum + month.total,
    0,
  );

  const monthlyAverage = forecastTotal / 12;

  const highestAmount = Math.max(
    ...chartData.map((month) => month.total),
  );

  const highestMonth =
    highestAmount > 0
      ? chartData.find((month) => month.total === highestAmount)?.month
      : null;

  return (
    <section className="mt-8 first:mt-0">
      <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="font-semibold text-ink">{currency}</h3>
          <p className="mt-1 text-sm text-pencil">
            Projected recurring expenses
          </p>
        </div>

        <p className="text-sm text-pencil">
          12-month outlook
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <ForecastInsight
          label="12-month total"
          value={formatMoney(forecastTotal, currency)}
          description="Projected subscription spending"
        />

        <ForecastInsight
          label="Monthly average"
          value={formatMoney(monthlyAverage, currency)}
          description="Average projected expense"
        />

        <ForecastInsight
          label="Highest spending month"
          value={highestMonth ?? "—"}
          description={
            highestMonth
              ? formatMoney(highestAmount, currency)
              : "No projected expenses"
          }
        />
      </div>

      <div
        className="mt-6 h-64 w-full"
        role="img"
        aria-label={`12-month ${currency} subscription expense forecast`}
      >
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart
            data={chartData}
            margin={{ top: 10, right: 8, left: 8, bottom: 0 }}
          >
            <defs>
              <linearGradient
                id={`forecast-${currency}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop
                  offset="0%"
                  stopColor="#9b7653"
                  stopOpacity={0.3}
                />
                <stop
                  offset="95%"
                  stopColor="#9b7653"
                  stopOpacity={0.02}
                />
              </linearGradient>
            </defs>

            <CartesianGrid
              stroke="#dedbd3"
              strokeDasharray="3 5"
              vertical={false}
            />

            <XAxis
              dataKey="month"
              tick={{ fill: "#77736b", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              interval="preserveStartEnd"
            />

            <YAxis
              tick={{ fill: "#77736b", fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              width={65}
              tickFormatter={(value) =>
                new Intl.NumberFormat("en-IN", {
                  notation: "compact",
                  maximumFractionDigits: 1,
                }).format(value)
              }
            />

            <Tooltip
              content={<ForecastTooltip currency={currency} />}
            />

            <Area
              type="monotone"
              dataKey="total"
              stroke="#9b7653"
              strokeWidth={2.5}
              fill={`url(#forecast-${currency})`}
              activeDot={{ r: 5, strokeWidth: 0 }}
              isAnimationActive={false}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-2 text-xs text-pencil">
        Estimates are based on scheduled renewal dates and current
        subscription prices.
      </p>
    </section>
  );
}

export default function ExpenseForecast({ forecast }) {
  if (!forecast?.months?.length) return null;

  const currencies = [
    ...new Set(
      forecast.months.flatMap((month) =>
        month.currencies.map((item) => item.currency),
      ),
    ),
  ].sort();

  if (currencies.length === 0) return null;

  return (
    <section
      aria-labelledby="expense-forecast-heading"
      className="mt-10 border border-rule bg-sheet p-5 sm:mt-16 sm:p-8"
    >
      <div className="max-w-2xl">
        <p className="text-sm font-semibold uppercase tracking-widest text-stamp">
          Looking ahead
        </p>

        <h2
          id="expense-forecast-heading"
          className="mt-2 font-display text-2xl font-semibold leading-snug sm:text-3xl"
        >
          Your expense forecast
        </h2>

        <p className="mt-2 text-sm leading-relaxed text-pencil">
          See how your recurring subscription expenses are projected
          to change over the next 12 months.
        </p>
      </div>

      {currencies.map((currency) => (
        <CurrencyForecast
          key={currency}
          currency={currency}
          months={forecast.months}
        />
      ))}
    </section>
  );
}