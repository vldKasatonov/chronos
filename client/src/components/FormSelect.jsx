import './FormSelect.css';

export default function FormSelect({ label, name, value, onChange, error, options }) {
    return (
        <div className={`form-field ${error ? 'form-field-error' : ''}`}>
            <label htmlFor={name} className="form-label">{label}</label>
            <select
                id={name}
                name={name}
                value={value}
                onChange={onChange}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? `${name}-error` : undefined}
                className="form-select"
            >
                {options.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                ))}
            </select>
            {error && (
                <span id={`${name}-error`} role="alert" className="form-error-text">
                    {error}
                </span>
            )}
        </div>
    );
}
