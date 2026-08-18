import { Request, Response, NextFunction } from 'express';
import { ZodError, z } from 'zod';
import { errorHandler } from '../src/middlewares/errorHandler';
import { ApiError } from '../src/utils/ApiError';

describe('Error Handler Middleware', () => {
  let mockReq: Request;
  let mockRes: Response;
  let mockNext: NextFunction;

  beforeEach(() => {
    mockReq = {} as Request;
    mockRes = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis(),
    } as unknown as Response;
    mockNext = jest.fn();
  });

  it('should handle ZodError with 400 status', () => {
    const schema = z.object({ email: z.string().email() });
    let zodError: ZodError;
    
    try {
      schema.parse({ email: 'invalid' });
    } catch (e) {
      zodError = e as ZodError;
    }

    errorHandler(zodError!, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(400);
    expect(mockRes.json).toHaveBeenCalledWith({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input',
        details: expect.arrayContaining([
          expect.objectContaining({
            field: 'email',
            message: expect.any(String),
          }),
        ]),
      },
    });
  });

  it('should handle ApiError with custom status code', () => {
    const apiError = ApiError.notFound('USER_NOT_FOUND', 'User not found');

    errorHandler(apiError, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(404);
    expect(mockRes.json).toHaveBeenCalledWith({
      error: {
        code: 'USER_NOT_FOUND',
        message: 'User not found',
      },
    });
  });

  it('should handle ApiError with details', () => {
    const apiError = ApiError.badRequest('VALIDATION_ERROR', 'Invalid input', [
      { field: 'email', message: 'Invalid email' },
    ]);

    errorHandler(apiError, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(400);
    expect(mockRes.json).toHaveBeenCalledWith({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid input',
        details: [{ field: 'email', message: 'Invalid email' }],
      },
    });
  });

  it('should handle generic Error with 500 status', () => {
    const genericError = new Error('Something went wrong');

    errorHandler(genericError, mockReq, mockRes, mockNext);

    expect(mockRes.status).toHaveBeenCalledWith(500);
    expect(mockRes.json).toHaveBeenCalledWith({
      error: {
        code: 'INTERNAL_ERROR',
        message: expect.any(String),
      },
    });
  });
});
