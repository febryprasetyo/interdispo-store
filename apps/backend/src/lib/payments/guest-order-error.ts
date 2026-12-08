/** Domain error for guest/customer order payment flows; routes map it to an HTTP response. */
export class GuestOrderError extends Error {
  constructor(
    public readonly status: number,
    public readonly code: string,
    message: string
  ) {
    super(message)
    this.name = "GuestOrderError"
  }
}
