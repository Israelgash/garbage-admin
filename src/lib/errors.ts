// An error the user should see, with the HTTP status the API should answer with.
export class AppError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}
