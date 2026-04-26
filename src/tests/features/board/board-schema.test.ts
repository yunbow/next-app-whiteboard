import { describe, it, expect } from "vitest";
import {
  CreateBoardSchema,
  UpdateBoardSchema,
  CreateBoardObjectSchema,
  UpdateBoardObjectSchema,
  CreateCommentSchema,
  UpdateCommentSchema,
  AddBoardMemberSchema,
} from "@/features/board/schema/board-schema";

describe("CreateBoardSchema", () => {
  const validInput = {
    title: "My Whiteboard",
    description: "A collaborative whiteboard",
    thumbnail: "https://example.com/thumb.jpg",
  };

  it("should validate valid input", () => {
    const result = CreateBoardSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("should require title", () => {
    const result = CreateBoardSchema.safeParse({ ...validInput, title: "" });
    expect(result.success).toBe(false);
  });

  it("should enforce title max length", () => {
    const result = CreateBoardSchema.safeParse({
      ...validInput,
      title: "a".repeat(201),
    });
    expect(result.success).toBe(false);
  });

  it("should enforce description max length", () => {
    const result = CreateBoardSchema.safeParse({
      ...validInput,
      description: "a".repeat(2001),
    });
    expect(result.success).toBe(false);
  });

  it("should validate thumbnail URL", () => {
    const result = CreateBoardSchema.safeParse({
      ...validInput,
      thumbnail: "invalid-url",
    });
    expect(result.success).toBe(false);
  });

  it("should accept optional description", () => {
    const { description, ...inputWithoutDescription } = validInput;
    const result = CreateBoardSchema.safeParse(inputWithoutDescription);
    expect(result.success).toBe(true);
  });

  it("should accept optional thumbnail", () => {
    const { thumbnail, ...inputWithoutThumbnail } = validInput;
    const result = CreateBoardSchema.safeParse(inputWithoutThumbnail);
    expect(result.success).toBe(true);
  });
});

describe("UpdateBoardSchema", () => {
  const validInput = {
    id: "clxyz123456789",
    title: "Updated Title",
    description: "Updated description",
    thumbnail: "https://example.com/new-thumb.jpg",
  };

  it("should validate valid input", () => {
    const result = UpdateBoardSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("should require valid cuid for id", () => {
    const result = UpdateBoardSchema.safeParse({ ...validInput, id: "invalid" });
    expect(result.success).toBe(false);
  });

  it("should accept partial updates", () => {
    const result = UpdateBoardSchema.safeParse({ id: "clxyz123456789" });
    expect(result.success).toBe(true);
  });

  it("should enforce title max length", () => {
    const result = UpdateBoardSchema.safeParse({
      ...validInput,
      title: "a".repeat(201),
    });
    expect(result.success).toBe(false);
  });
});

describe("CreateBoardObjectSchema", () => {
  const validInput = {
    boardId: "clxyz123456789",
    type: "pen" as const,
    data: '{"points": []}',
    layer: 0,
    locked: false,
  };

  it("should validate valid input", () => {
    const result = CreateBoardObjectSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("should require valid cuid for boardId", () => {
    const result = CreateBoardObjectSchema.safeParse({
      ...validInput,
      boardId: "invalid",
    });
    expect(result.success).toBe(false);
  });

  it("should validate object type", () => {
    const result = CreateBoardObjectSchema.safeParse({
      ...validInput,
      type: "invalid",
    });
    expect(result.success).toBe(false);
  });

  it("should accept pen type", () => {
    const result = CreateBoardObjectSchema.safeParse({
      ...validInput,
      type: "pen",
    });
    expect(result.success).toBe(true);
  });

  it("should accept shape type", () => {
    const result = CreateBoardObjectSchema.safeParse({
      ...validInput,
      type: "shape",
    });
    expect(result.success).toBe(true);
  });

  it("should accept text type", () => {
    const result = CreateBoardObjectSchema.safeParse({
      ...validInput,
      type: "text",
    });
    expect(result.success).toBe(true);
  });

  it("should accept image type", () => {
    const result = CreateBoardObjectSchema.safeParse({
      ...validInput,
      type: "image",
    });
    expect(result.success).toBe(true);
  });

  it("should require data", () => {
    const result = CreateBoardObjectSchema.safeParse({
      ...validInput,
      data: "",
    });
    expect(result.success).toBe(false);
  });

  it("should default layer to 0", () => {
    const { layer, ...inputWithoutLayer } = validInput;
    const result = CreateBoardObjectSchema.safeParse(inputWithoutLayer);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.layer).toBe(0);
    }
  });

  it("should default locked to false", () => {
    const { locked, ...inputWithoutLocked } = validInput;
    const result = CreateBoardObjectSchema.safeParse(inputWithoutLocked);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.locked).toBe(false);
    }
  });

  it("should enforce layer minimum", () => {
    const result = CreateBoardObjectSchema.safeParse({
      ...validInput,
      layer: -1,
    });
    expect(result.success).toBe(false);
  });
});

describe("UpdateBoardObjectSchema", () => {
  const validInput = {
    id: "clxyz123456789",
    data: '{"points": [1, 2, 3]}',
    layer: 1,
    locked: true,
  };

  it("should validate valid input", () => {
    const result = UpdateBoardObjectSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("should require valid cuid for id", () => {
    const result = UpdateBoardObjectSchema.safeParse({
      ...validInput,
      id: "invalid",
    });
    expect(result.success).toBe(false);
  });

  it("should accept partial updates", () => {
    const result = UpdateBoardObjectSchema.safeParse({ id: "clxyz123456789" });
    expect(result.success).toBe(true);
  });
});

describe("CreateCommentSchema", () => {
  const validInput = {
    boardId: "clxyz123456789",
    content: "Great work!",
    x: 100.5,
    y: 200.5,
  };

  it("should validate valid input", () => {
    const result = CreateCommentSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("should require valid cuid for boardId", () => {
    const result = CreateCommentSchema.safeParse({
      ...validInput,
      boardId: "invalid",
    });
    expect(result.success).toBe(false);
  });

  it("should require content", () => {
    const result = CreateCommentSchema.safeParse({ ...validInput, content: "" });
    expect(result.success).toBe(false);
  });

  it("should enforce content max length", () => {
    const result = CreateCommentSchema.safeParse({
      ...validInput,
      content: "a".repeat(1001),
    });
    expect(result.success).toBe(false);
  });

  it("should require x coordinate", () => {
    const { x, ...inputWithoutX } = validInput;
    const result = CreateCommentSchema.safeParse(inputWithoutX);
    expect(result.success).toBe(false);
  });

  it("should require y coordinate", () => {
    const { y, ...inputWithoutY } = validInput;
    const result = CreateCommentSchema.safeParse(inputWithoutY);
    expect(result.success).toBe(false);
  });
});

describe("UpdateCommentSchema", () => {
  const validInput = {
    id: "clxyz123456789",
    content: "Updated comment",
  };

  it("should validate valid input", () => {
    const result = UpdateCommentSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("should require valid cuid for id", () => {
    const result = UpdateCommentSchema.safeParse({ ...validInput, id: "invalid" });
    expect(result.success).toBe(false);
  });

  it("should require content", () => {
    const result = UpdateCommentSchema.safeParse({ ...validInput, content: "" });
    expect(result.success).toBe(false);
  });

  it("should enforce content max length", () => {
    const result = UpdateCommentSchema.safeParse({
      ...validInput,
      content: "a".repeat(1001),
    });
    expect(result.success).toBe(false);
  });
});

describe("AddBoardMemberSchema", () => {
  const validInput = {
    boardId: "clxyz123456789",
    userId: "clusr123456789",
    role: "editor" as const,
  };

  it("should validate valid input", () => {
    const result = AddBoardMemberSchema.safeParse(validInput);
    expect(result.success).toBe(true);
  });

  it("should require valid cuid for boardId", () => {
    const result = AddBoardMemberSchema.safeParse({
      ...validInput,
      boardId: "invalid",
    });
    expect(result.success).toBe(false);
  });

  it("should require valid cuid for userId", () => {
    const result = AddBoardMemberSchema.safeParse({
      ...validInput,
      userId: "invalid",
    });
    expect(result.success).toBe(false);
  });

  it("should validate role", () => {
    const result = AddBoardMemberSchema.safeParse({
      ...validInput,
      role: "invalid",
    });
    expect(result.success).toBe(false);
  });

  it("should accept owner role", () => {
    const result = AddBoardMemberSchema.safeParse({
      ...validInput,
      role: "owner",
    });
    expect(result.success).toBe(true);
  });

  it("should accept editor role", () => {
    const result = AddBoardMemberSchema.safeParse({
      ...validInput,
      role: "editor",
    });
    expect(result.success).toBe(true);
  });

  it("should accept viewer role", () => {
    const result = AddBoardMemberSchema.safeParse({
      ...validInput,
      role: "viewer",
    });
    expect(result.success).toBe(true);
  });

  it("should default role to viewer", () => {
    const { role, ...inputWithoutRole } = validInput;
    const result = AddBoardMemberSchema.safeParse(inputWithoutRole);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.role).toBe("viewer");
    }
  });
});
