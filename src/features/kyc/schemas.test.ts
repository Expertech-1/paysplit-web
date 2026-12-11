import { describe, expect, it } from "vitest";

import { identitySchema, profileSchema, selfieSchema } from "./schemas";

describe("profileSchema", () => {
  it.each(["08031234567", "+2348031234567", "0803 123 4567", "+234 0803 123 4567"])("accepts %s", (phoneNumber) => {
    expect(profileSchema.safeParse({ country: "NG", phoneNumber }).success).toBe(true);
  });

  it.each(["", "12345", "08231234567", "+447911123456"])("rejects %j", (phoneNumber) => {
    expect(profileSchema.safeParse({ country: "NG", phoneNumber }).success).toBe(false);
  });
});

describe("identitySchema", () => {
  it("needs exactly 11 digits", () => {
    expect(identitySchema.safeParse({ idType: "bvn", idNumber: " 22234918239 " }).data).toEqual({
      idType: "bvn",
      idNumber: "22234918239",
    });
    expect(identitySchema.safeParse({ idType: "nin", idNumber: "2223491823" }).success).toBe(false);
    expect(identitySchema.safeParse({ idType: "nin", idNumber: "2223491823a" }).success).toBe(false);
  });
});

describe("selfieSchema", () => {
  it("accepts only JPEG data URLs", () => {
    expect(selfieSchema.safeParse("data:image/jpeg;base64,/9j/").success).toBe(true);
    expect(selfieSchema.safeParse("data:image/png;base64,iVBO").success).toBe(false);
  });
});
