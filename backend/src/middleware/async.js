/**
 * Express 5 forwards rejected promises to the error middleware on its own, but
 * wrapping keeps the intent visible at every route and keeps these handlers
 * working if the app is ever mounted under Express 4.
 */
export const asyncHandler = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next)

export default asyncHandler
