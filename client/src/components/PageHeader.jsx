import Field from './Field.jsx';

// The page title with the date picker beside it.
export default function PageHeader({ title, date, onDateChange }) {
  return (
    <div className="page-header">
      <h1>{title}</h1>
      <div className="date-picker">
        <Field
          label="Date"
          type="date"
          value={date}
          onChange={(e) => onDateChange(e.target.value)}
        />
      </div>
    </div>
  );
}
