import { RegisterSchema, LoginSchema, RefreshSchema, LogoutSchema, UpdateProfileSchema } from '../../src/schemas/auth.schema';

describe('Auth Schemas', () => {
  describe('RegisterSchema', () => {
    const validData = {
      email: 'test@example.com',
      name: 'John Doe',
      password: 'password123',
    };

    it('should accept valid registration data', () => {
      const result = RegisterSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should reject invalid email format', () => {
      const result = RegisterSchema.safeParse({ ...validData, email: 'not-an-email' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].path).toContain('email');
      }
    });

    it('should reject empty name', () => {
      const result = RegisterSchema.safeParse({ ...validData, name: '' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].path).toContain('name');
      }
    });

    it('should reject password shorter than 8 characters', () => {
      const result = RegisterSchema.safeParse({ ...validData, password: '1234567' });
      expect(result.success).toBe(false);
      if (!result.success) {
        expect(result.error.errors[0].path).toContain('password');
      }
    });

    it('should reject missing required fields', () => {
      const result = RegisterSchema.safeParse({});
      expect(result.success).toBe(false);
    });
  });

  describe('LoginSchema', () => {
    const validData = {
      email: 'test@example.com',
      password: 'password123',
    };

    it('should accept valid login data', () => {
      const result = LoginSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('should reject invalid email', () => {
      const result = LoginSchema.safeParse({ ...validData, email: 'invalid' });
      expect(result.success).toBe(false);
    });

    it('should reject empty password', () => {
      const result = LoginSchema.safeParse({ ...validData, password: '' });
      expect(result.success).toBe(false);
    });
  });

  describe('RefreshSchema', () => {
    it('should accept valid refresh token', () => {
      const result = RefreshSchema.safeParse({ refreshToken: 'valid-token-123' });
      expect(result.success).toBe(true);
    });

    it('should reject empty refresh token', () => {
      const result = RefreshSchema.safeParse({ refreshToken: '' });
      expect(result.success).toBe(false);
    });
  });

  describe('LogoutSchema', () => {
    it('should accept valid refresh token', () => {
      const result = LogoutSchema.safeParse({ refreshToken: 'valid-token-123' });
      expect(result.success).toBe(true);
    });

    it('should reject empty refresh token', () => {
      const result = LogoutSchema.safeParse({ refreshToken: '' });
      expect(result.success).toBe(false);
    });
  });

  describe('UpdateProfileSchema', () => {
    it('should accept valid update data', () => {
      const result = UpdateProfileSchema.safeParse({ name: 'New Name' });
      expect(result.success).toBe(true);
    });

    it('should accept password update', () => {
      const result = UpdateProfileSchema.safeParse({ password: 'newpassword123' });
      expect(result.success).toBe(true);
    });

    it('should accept empty update (all optional)', () => {
      const result = UpdateProfileSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('should reject short password', () => {
      const result = UpdateProfileSchema.safeParse({ password: '1234567' });
      expect(result.success).toBe(false);
    });
  });
});
