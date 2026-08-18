import { z } from 'zod';

// ─── Project Schemas ───────────────────────────────────────────────────────────

export const CreateProjectSchema = z.object({
  name: z.string().min(1, 'Project name is required').max(200),
  description: z.string().max(2000).optional(),
});

export const UpdateProjectSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).optional(),
});

// ─── Member Schemas ────────────────────────────────────────────────────────────

export const AddMemberSchema = z.object({
  email: z.string().email('Invalid email format'),
  role: z.enum(['ADMIN', 'MEMBER']).default('MEMBER'),
});

export const UpdateMemberRoleSchema = z.object({
  role: z.enum(['OWNER', 'ADMIN', 'MEMBER']),
});

// ─── Inferred Types ────────────────────────────────────────────────────────────

export type CreateProjectDTO = z.infer<typeof CreateProjectSchema>;
export type UpdateProjectDTO = z.infer<typeof UpdateProjectSchema>;
export type AddMemberDTO = z.infer<typeof AddMemberSchema>;
export type UpdateMemberRoleDTO = z.infer<typeof UpdateMemberRoleSchema>;
