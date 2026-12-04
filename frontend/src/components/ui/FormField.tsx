import { Eye, EyeOff } from 'lucide-react'
import { useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react'

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  hint?: ReactNode
}

export function FormField({ label, error, hint, id, type = 'text', ...inputProps }: FormFieldProps) {
  const inputId = id ?? inputProps.name
  const [revealed, setRevealed] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const isPassword = type === 'password'

  const input = (
    <input
      ref={inputRef}
      id={inputId}
      type={isPassword && revealed ? 'text' : type}
      className={`input ${isPassword ? 'pr-12' : ''} ${
        error ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : ''
      }`}
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${inputId}-error` : undefined}
      {...inputProps}
    />
  )

  return (
    <div>
      <label className="label" htmlFor={inputId}>
        {label}
      </label>

      {isPassword ? (
        <div className="relative">
          {input}
          <button
            type="button"
            className="absolute right-2 top-1/2 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full text-brand-500 transition hover:bg-brand-100 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            aria-label={revealed ? 'Hide password' : 'Show password'}
            aria-pressed={revealed}
            title={revealed ? 'Hide password' : 'Show password'}
            // Keep focus in the field so the user can keep typing after the toggle.
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setRevealed((visible) => !visible)
              inputRef.current?.focus()
            }}
          >
            {revealed ? (
              <EyeOff size={17} strokeWidth={1.8} aria-hidden="true" />
            ) : (
              <Eye size={17} strokeWidth={1.8} aria-hidden="true" />
            )}
          </button>
        </div>
      ) : (
        input
      )}

      {error ? (
        <p id={`${inputId}-error`} className="mt-1 text-xs font-medium text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1 text-xs text-brand-500">{hint}</p>
      ) : null}
    </div>
  )
}

interface TextAreaFieldProps {
  label: string
  error?: string
  name: string
  rows?: number
  value: string
  onChange: (value: string) => void
  placeholder?: string
  maxLength?: number
}

export function TextAreaField({
  label,
  error,
  name,
  rows = 4,
  value,
  onChange,
  placeholder,
  maxLength,
}: TextAreaFieldProps) {
  return (
    <div>
      <label className="label" htmlFor={name}>
        {label}
      </label>
      <textarea
        id={name}
        name={name}
        rows={rows}
        value={value}
        maxLength={maxLength}
        placeholder={placeholder}
        onChange={(event) => onChange(event.target.value)}
        className={`input resize-y ${error ? 'border-red-400 focus:border-red-500 focus:ring-red-100' : ''}`}
      />
      {error ? <p className="mt-1 text-xs font-medium text-red-600">{error}</p> : null}
    </div>
  )
}
