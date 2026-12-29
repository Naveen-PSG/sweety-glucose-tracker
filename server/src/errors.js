export class HttpError extends Error {
  constructor(status, message, field) {
    super(message);
    this.status = status;
    this.field = field;
  }
}

// Express knows this is an error handler because it takes four arguments.
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    const error = { message: err.message };
    if (err.field) error.field = err.field;
    return res.status(err.status).json({ error });
  }

  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: { message: 'Request body is not valid JSON.' } });
  }

  // Express's own errors for bad requests, such as a body that is too large.
  if (err.status >= 400 && err.status < 500) {
    return res
      .status(err.status)
      .json({ error: { message: 'The request could not be processed.' } });
  }

  console.error(err);
  res.status(500).json({ error: { message: 'Something went wrong. Please try again.' } });
}
