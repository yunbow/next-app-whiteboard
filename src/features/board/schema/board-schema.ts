import { z } from "zod";

export const CreateBoardSchema = z.object({
  title: z.string().min(1, "Title is required").max(200, "Title too long"),
  description: z.string().max(2000, "Description too long").optional(),
  thumbnail: z.string().url("Invalid URL").optional(),
});

export const UpdateBoardSchema = z.object({
  id: z.string().cuid(),
  title: z.string().min(1, "Title is required").max(200, "Title too long").optional(),
  description: z.string().max(2000, "Description too long").optional(),
  thumbnail: z.string().url("Invalid URL").optional(),
  isPublic: z.boolean().optional(),
  publicRole: z.enum(["viewer", "editor"]).optional(),
});

export const CreateBoardObjectSchema = z.object({
  boardId: z.string().cuid(),
  type: z.enum(["pen", "shape", "text", "image"]),
  data: z.string().min(1, "Data is required"),
  layer: z.number().int().min(0).default(0),
  locked: z.boolean().default(false),
});

export const UpdateBoardObjectSchema = z.object({
  id: z.string().cuid(),
  data: z.string().min(1, "Data is required").optional(),
  layer: z.number().int().min(0).optional(),
  locked: z.boolean().optional(),
});

export const CreateCommentSchema = z.object({
  boardId: z.string().cuid(),
  content: z.string().min(1, "Content is required").max(1000, "Content too long"),
  x: z.number(),
  y: z.number(),
});

export const UpdateCommentSchema = z.object({
  id: z.string().cuid(),
  content: z.string().min(1, "Content is required").max(1000, "Content too long"),
});

export const AddBoardMemberSchema = z.object({
  boardId: z.string().cuid(),
  userId: z.string().cuid(),
  role: z.enum(["owner", "editor", "viewer"]).default("viewer"),
});

export type CreateBoardInput = z.infer<typeof CreateBoardSchema>;
export type UpdateBoardInput = z.infer<typeof UpdateBoardSchema>;
export type CreateBoardObjectInput = z.infer<typeof CreateBoardObjectSchema>;
export type UpdateBoardObjectInput = z.infer<typeof UpdateBoardObjectSchema>;
export type CreateCommentInput = z.infer<typeof CreateCommentSchema>;
export type UpdateCommentInput = z.infer<typeof UpdateCommentSchema>;
export type AddBoardMemberInput = z.infer<typeof AddBoardMemberSchema>;
