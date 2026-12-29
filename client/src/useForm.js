import { useState } from 'react';

// Handles the saving state and server errors that every form needs.
export function useForm(submit) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await submit();
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  // The message for one field, or for the whole form when no field is given.
  const errorFor = (field) => (error && error.field === field ? error.message : '');

  return { saving, handleSubmit, errorFor };
}
