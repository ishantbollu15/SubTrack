
const rules = [
  {
    label: "At least 8 characters",
    test: (password) => password.length >= 8,
  },
  {
    label: "At least one uppercase letter",
    test: (password) => /[A-Z]/.test(password),
  },
  {
    label: "At least one lowercase letter",
    test: (password) => /[a-z]/.test(password),
  },
  {
    label: "At least one number",
    test: (password) => /[0-9]/.test(password),
  },
  {
    label: "At least one special character",
    test: (password) => /[^A-Za-z0-9]/.test(password),
  },
  {
    label: "Maximum 128 characters",
    test: (password) => password.length <= 128,
  },
];

export default function PasswordStrength({ password = "" }) {
  const passedCount = rules.filter((rule) => rule.test(password)).length;
  const isTooLong = password.length > 128;

  const strength = isTooLong
    ? "Invalid"
    : passedCount <= 2
      ? "Weak"
      : passedCount <= 4
        ? "Medium"
        : "Strong";

  const strengthColor = isTooLong
    ? "bg-red-500"
    : strength === "Weak"
      ? "bg-red-500"
      : strength === "Medium"
        ? "bg-yellow-500"
        : "bg-green-500";

  if (!password) return null;

  return (
    <div className="mt-3 space-y-2">
      <div className="flex items-center justify-between text-sm">
        <span className="font-medium">Password strength</span>
        <span>{strength}</span>
      </div>

      <div className="h-2 overflow-hidden rounded-full bg-gray-200">
        <div
          className={`h-full rounded-full transition-all duration-300 ${strengthColor}`}
          style={{ width: `${(passedCount / rules.length) * 100}%` }}
        />
      </div>

      <ul className="space-y-1 text-sm">
        {rules.map((rule) => {
          const passed = rule.test(password);

          return (
            <li
              key={rule.label}
              className={passed ? "text-green-600" : "text-gray-500"}
            >
              {passed ? "✓" : "○"} {rule.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}