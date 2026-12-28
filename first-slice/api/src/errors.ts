export class HttpError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
  ) {
    super(message);
  }
}

// A record of another company, or of another dhaba, is reported as "not found"
// and never as "forbidden", so the answer does not confirm it exists.
export const notFound = (what = "Record") => new HttpError(404, "NOT_FOUND", `${what} not found.`);
export const forbidden = (message = "This role cannot do that.") => new HttpError(403, "FORBIDDEN", message);
export const unprocessable = (code: string, message: string) => new HttpError(422, code, message);
