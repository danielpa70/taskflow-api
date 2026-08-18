import { CreateProjectSchema, UpdateProjectSchema, AddMemberSchema, UpdateMemberRoleSchema } from '../../src/schemas/project.schema';

describe('Project Schemas', () => {
  describe('CreateProjectSchema', () => {
    it('should accept valid project data', () => {
      const result = CreateProjectSchema.safeParse({ name: 'My Project' });
      expect(result.success).toBe(true);
    });

    it('should accept project with description', () => {
      const result = CreateProjectSchema.safeParse({
        name: 'My Project',
        description: 'A great project',
      });
      expect(result.success).toBe(true);
    });

    it('should reject empty name', () => {
      const result = CreateProjectSchema.safeParse({ name: '' });
      expect(result.success).toBe(false);
    });

    it('should reject name longer than 200 characters', () => {
      const result = CreateProjectSchema.safeParse({ name: 'a'.repeat(201) });
      expect(result.success).toBe(false);
    });
  });

  describe('UpdateProjectSchema', () => {
    it('should accept valid update', () => {
      const result = UpdateProjectSchema.safeParse({ name: 'Updated Name' });
      expect(result.success).toBe(true);
    });

    it('should accept empty update', () => {
      const result = UpdateProjectSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('should reject empty name', () => {
      const result = UpdateProjectSchema.safeParse({ name: '' });
      expect(result.success).toBe(false);
    });
  });

  describe('AddMemberSchema', () => {
    it('should accept valid member data', () => {
      const result = AddMemberSchema.safeParse({ email: 'user@example.com' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.role).toBe('MEMBER'); // default value
      }
    });

    it('should accept explicit role', () => {
      const result = AddMemberSchema.safeParse({ email: 'user@example.com', role: 'ADMIN' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.role).toBe('ADMIN');
      }
    });

    it('should reject invalid email', () => {
      const result = AddMemberSchema.safeParse({ email: 'not-an-email' });
      expect(result.success).toBe(false);
    });

    it('should reject invalid role', () => {
      const result = AddMemberSchema.safeParse({ email: 'user@example.com', role: 'INVALID' });
      expect(result.success).toBe(false);
    });
  });

  describe('UpdateMemberRoleSchema', () => {
    it('should accept valid role', () => {
      const result = UpdateMemberRoleSchema.safeParse({ role: 'ADMIN' });
      expect(result.success).toBe(true);
    });

    it('should accept MEMBER role', () => {
      const result = UpdateMemberRoleSchema.safeParse({ role: 'MEMBER' });
      expect(result.success).toBe(true);
    });

    it('should accept OWNER role', () => {
      const result = UpdateMemberRoleSchema.safeParse({ role: 'OWNER' });
      expect(result.success).toBe(true);
    });

    it('should reject invalid role', () => {
      const result = UpdateMemberRoleSchema.safeParse({ role: 'SUPERADMIN' });
      expect(result.success).toBe(false);
    });
  });
});
