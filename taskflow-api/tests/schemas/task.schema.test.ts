import { CreateTaskSchema, UpdateTaskSchema, TaskFilterSchema } from '../../src/schemas/task.schema';

describe('Task Schemas', () => {
  describe('CreateTaskSchema', () => {
    it('should accept valid task data', () => {
      const result = CreateTaskSchema.safeParse({ title: 'My Task' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.priority).toBe('MEDIUM'); // default value
      }
    });

    it('should accept task with all fields', () => {
      const result = CreateTaskSchema.safeParse({
        title: 'My Task',
        description: 'Task description',
        priority: 'HIGH',
        assigneeId: '550e8400-e29b-41d4-a716-446655440000',
        dueDate: '2024-12-31T23:59:59.000Z',
      });
      expect(result.success).toBe(true);
    });

    it('should reject empty title', () => {
      const result = CreateTaskSchema.safeParse({ title: '' });
      expect(result.success).toBe(false);
    });

    it('should reject invalid priority', () => {
      const result = CreateTaskSchema.safeParse({ title: 'Task', priority: 'INVALID' });
      expect(result.success).toBe(false);
    });

    it('should reject invalid UUID for assigneeId', () => {
      const result = CreateTaskSchema.safeParse({ title: 'Task', assigneeId: 'not-a-uuid' });
      expect(result.success).toBe(false);
    });

    it('should reject invalid datetime format', () => {
      const result = CreateTaskSchema.safeParse({ title: 'Task', dueDate: 'not-a-date' });
      expect(result.success).toBe(false);
    });
  });

  describe('UpdateTaskSchema', () => {
    it('should accept valid update', () => {
      const result = UpdateTaskSchema.safeParse({ title: 'Updated Title' });
      expect(result.success).toBe(true);
    });

    it('should accept empty update', () => {
      const result = UpdateTaskSchema.safeParse({});
      expect(result.success).toBe(true);
    });

    it('should accept status update', () => {
      const result = UpdateTaskSchema.safeParse({ status: 'IN_PROGRESS' });
      expect(result.success).toBe(true);
    });

    it('should reject invalid status', () => {
      const result = UpdateTaskSchema.safeParse({ status: 'INVALID' });
      expect(result.success).toBe(false);
    });

    it('should reject empty title', () => {
      const result = UpdateTaskSchema.safeParse({ title: '' });
      expect(result.success).toBe(false);
    });
  });

  describe('TaskFilterSchema', () => {
    it('should accept empty filter (defaults)', () => {
      const result = TaskFilterSchema.safeParse({});
      expect(result.success).toBe(true);
      if (result.success) {
        expect(result.data.sortBy).toBe('position');
        expect(result.data.page).toBe(1);
        expect(result.data.pageSize).toBe(20);
      }
    });

    it('should accept valid filter', () => {
      const result = TaskFilterSchema.safeParse({
        status: 'TODO',
        priority: 'HIGH',
        search: 'deploy',
        page: 2,
        pageSize: 10,
      });
      expect(result.success).toBe(true);
    });

    it('should reject invalid status', () => {
      const result = TaskFilterSchema.safeParse({ status: 'INVALID' });
      expect(result.success).toBe(false);
    });

    it('should reject page < 1', () => {
      const result = TaskFilterSchema.safeParse({ page: 0 });
      expect(result.success).toBe(false);
    });

    it('should reject pageSize > 100', () => {
      const result = TaskFilterSchema.safeParse({ pageSize: 101 });
      expect(result.success).toBe(false);
    });

    it('should coerce string numbers to numbers', () => {
      const result = TaskFilterSchema.safeParse({ page: '2', pageSize: '10' });
      expect(result.success).toBe(true);
      if (result.success) {
        expect(typeof result.data.page).toBe('number');
        expect(result.data.page).toBe(2);
      }
    });
  });
});
