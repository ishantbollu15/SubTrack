export default function FormField({
  label,
  id,
  type = "text",
  error,
  registration,
  ...rest
}) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium">
        {label}
      </label>
      <input
        id={id}
        type={type}
        aria-invalid={error ? "true" : undefined}
        className={`field ${error ? "field-error" : ""}`}
        {...registration}
        {...rest}
      />
      {error && <p className="mt-1 text-sm text-stamp">{error.message}</p>}
    </div>
  );
}