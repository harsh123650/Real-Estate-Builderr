import { z } from "zod";

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(80, "Name must be under 80 characters"),
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(100, "Password is too long"),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Please enter a valid email address").toLowerCase(),
  password: z.string().min(1, "Password is required"),
});

const optionalCoverImageSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine(
    (val) => {
      if (!val) return true;
      return val.startsWith("http://") || val.startsWith("https://") || val.startsWith("/");
    },
    { message: "Cover image must be a valid URL or relative path starting with /" }
  );

export const projectCreateSchema = z.object({
  name: z.string().trim().min(2, "Project name must be at least 2 characters").max(120),
  city: z.string().trim().min(2, "City is required").max(80),
  area: z.string().trim().min(2, "Area / locality is required").max(120),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(2000),
  possessionDate: z.string().refine((val) => !Number.isNaN(Date.parse(val)), {
    message: "Please provide a valid possession date",
  }),
  coverImage: optionalCoverImageSchema,
});

export const projectUpdateSchema = projectCreateSchema.partial();

export const towerCreateSchema = z.object({
  name: z.string().trim().min(1, "Tower name is required").max(60),
  numberOfFloors: z.coerce
    .number()
    .int("Number of floors must be an integer")
    .min(1, "Minimum 1 floor")
    .max(100, "Maximum 100 floors"),
  unitsPerFloor: z.coerce
    .number()
    .int("Units per floor must be an integer")
    .min(1, "Minimum 1 unit per floor")
    .max(26, "Maximum 26 units per floor"),
});

export const towerUpdateSchema = towerCreateSchema.partial();

export const generateUnitsSchema = z.object({
  numberOfFloors: z.coerce
    .number()
    .int("Number of floors must be an integer")
    .min(1, "Floors must be between 1 and 100")
    .max(100, "Floors must be between 1 and 100"),
  unitsPerFloor: z.coerce
    .number()
    .int("Units per floor must be an integer")
    .min(1, "Units per floor must be between 1 and 26")
    .max(26, "Units per floor must be between 1 and 26"),
  defaultConfiguration: z
    .enum(["1 BHK", "2 BHK", "3 BHK", "4 BHK", "Studio", "Penthouse"])
    .optional()
    .default("2 BHK"),
  defaultCarpetArea: z.coerce
    .number()
    .positive("Carpet area must be positive")
    .max(25000, "Carpet area is unrealistically large")
    .optional()
    .default(850),
  defaultPrice: z.coerce
    .number()
    .positive("Price must be positive")
    .max(10000000000, "Price exceeds maximum allowed value")
    .optional()
    .default(7500000),
  defaultFacing: z.string().trim().max(40).optional().nullable(),
});

export const unitUpdateSchema = z.object({
  configuration: z
    .string()
    .trim()
    .min(2, "Configuration is required")
    .max(40, "Configuration too long"),
  carpetArea: z.coerce
    .number()
    .positive("Carpet area must be greater than 0")
    .max(25000, "Carpet area too large"),
  price: z.coerce
    .number()
    .positive("Price must be greater than 0")
    .max(10000000000, "Price too large"),
  facing: z.string().trim().max(40).optional().nullable(),
});

export const unitStatusSchema = z.object({
  status: z.enum(["AVAILABLE", "ON_HOLD", "BOOKED"]),
  resolveActiveHold: z.boolean().optional().default(false),
});
