class ErrorResponse extends Error {
  constructor(message, statusCode) {
    super(message)
    this.statusCode = statusCode
  }
}

class ValidationError extends ErrorResponse {
  constructor(message) {
    super(message, 400)
  }
}

class NotFoundError extends ErrorResponse {
  constructor(message = 'Resource not found') {
    super(message, 404)
  }
}

export default ErrorResponse