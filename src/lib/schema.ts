import { z } from "zod";

/* -------------------------------------------------------------------------- */
/*                                 Enum values                                */
/* -------------------------------------------------------------------------- */

export const PRODUCT_TYPES = [
  "saas",
  "mobile-app",
  "ai-tool",
  "b2b",
  "devtool",
  "consumer",
  "content-creator",
] as const;

export const AUDIENCE_TYPES = ["real-customers", "builders", "mixed"] as const;

export const LOCALE_REGIONS = ["zh-TW", "global-en", "both"] as const;

export const PRICING_TYPES = ["free", "paid", "freemium"] as const;

export const PROMO_FRIENDLINESS = ["high", "medium", "strict"] as const;

export const PLATFORMS = [
  "reddit",
  "x",
  "threads",
  "fb-group",
  "discord",
  "directory",
  "newsletter",
  "forum",
  "community",
  "media",
  "social",
] as const;

export const ProductTypeSchema = z.enum(PRODUCT_TYPES);
export const AudienceTypeSchema = z.enum(AUDIENCE_TYPES);
export const LocaleRegionSchema = z.enum(LOCALE_REGIONS);
export const PricingSchema = z.enum(PRICING_TYPES);
export const PromoFriendlinessSchema = z.enum(PROMO_FRIENDLINESS);
export const PlatformSchema = z.enum(PLATFORMS);

export type ProductType = z.infer<typeof ProductTypeSchema>;
export type AudienceType = z.infer<typeof AudienceTypeSchema>;
export type LocaleRegion = z.infer<typeof LocaleRegionSchema>;
export type Pricing = z.infer<typeof PricingSchema>;
export type PromoFriendliness = z.infer<typeof PromoFriendlinessSchema>;
export type Platform = z.infer<typeof PlatformSchema>;

/* -------------------------------------------------------------------------- */
/*                               Shared helpers                               */
/* -------------------------------------------------------------------------- */

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Returns true when `value` is `YYYY-MM-DD` and denotes a real calendar date. */
export function isRealCalendarDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

const NonEmptyString = z.string().trim().min(1);

/** Only `http:` / `https:` URLs (rejects `javascript:`, `data:`, `ftp:` …). */
export const HttpUrlSchema = z.url({ protocol: /^https?$/ });

function uniqueArray<T extends z.ZodType>(item: T, label: string) {
  return z
    .array(item)
    .min(1)
    .refine((arr) => new Set(arr).size === arr.length, {
      message: `${label} must not contain duplicates`,
    });
}

/* -------------------------------------------------------------------------- */
/*                              Localized content                             */
/* -------------------------------------------------------------------------- */

export const LocalizedTextSchema = z.strictObject({
  zhHant: NonEmptyString,
  en: NonEmptyString,
});

export const LocalizedListSchema = z.strictObject({
  zhHant: z.array(NonEmptyString).min(1),
  en: z.array(NonEmptyString).min(1),
});

export type LocalizedText = z.infer<typeof LocalizedTextSchema>;
export type LocalizedList = z.infer<typeof LocalizedListSchema>;

/* -------------------------------------------------------------------------- */
/*                                Case studies                                */
/* -------------------------------------------------------------------------- */

/**
 * `summary` is the only required text so real, sourced case studies can be
 * stored verbatim without inventing a title or takeaway. `isExample: true`
 * marks an illustrative / fictional scenario and is the only thing that should
 * trigger an "example" badge in the UI.
 */
export const CaseStudySchema = z.strictObject({
  title: LocalizedTextSchema.optional(),
  summary: LocalizedTextSchema,
  takeaway: LocalizedTextSchema.optional(),
  sourceUrl: HttpUrlSchema.optional(),
  isExample: z.boolean().default(false),
});

export type CaseStudy = z.infer<typeof CaseStudySchema>;

/* -------------------------------------------------------------------------- */
/*                             Anti-removal tips                              */
/* -------------------------------------------------------------------------- */

/**
 * Supports both shapes of guidance:
 * - `guidance`: free-form bullets, e.g. imported verbatim from research notes;
 * - `dos` / `donts`: structured advice.
 * At least one of the three must be present. Importers must not synthesize
 * `dos` / `donts` from free-form text.
 */
export const AntiRemovalTipsSchema = z
  .strictObject({
    guidance: LocalizedListSchema.optional(),
    dos: LocalizedListSchema.optional(),
    donts: LocalizedListSchema.optional(),
  })
  .refine((t) => t.guidance !== undefined || t.dos !== undefined || t.donts !== undefined, {
    message: "antiRemovalTips must include at least one of guidance, dos or donts",
  });

export type AntiRemovalTips = z.infer<typeof AntiRemovalTipsSchema>;

/* -------------------------------------------------------------------------- */
/*                                   Channel                                  */
/* -------------------------------------------------------------------------- */

/** Strict: unknown keys are rejected (catches typos from manual or automated edits). */
export const ChannelSchema = z.strictObject({
  slug: z.string().regex(SLUG_PATTERN, {
    message: "slug must be lowercase kebab-case (a-z, 0-9, single hyphens)",
  }),
  name: LocalizedTextSchema,
  url: HttpUrlSchema,
  platform: PlatformSchema,
  audienceType: AudienceTypeSchema,
  productTypes: uniqueArray(ProductTypeSchema, "productTypes"),
  localeRegion: LocaleRegionSchema,
  pricing: PricingSchema,
  promoFriendliness: PromoFriendlinessSchema,
  summary: LocalizedTextSchema,
  targetAudience: LocalizedTextSchema,
  promoRules: LocalizedListSchema,
  antiRemovalTips: AntiRemovalTipsSchema,
  caseStudies: z.array(CaseStudySchema).min(1),
  tags: uniqueArray(NonEmptyString, "tags"),
  lastVerifiedAt: z
    .string()
    .regex(ISO_DATE_PATTERN, { message: "lastVerifiedAt must be YYYY-MM-DD" })
    .refine(isRealCalendarDate, {
      message: "lastVerifiedAt must be a real calendar date",
    }),
  sampleData: z.boolean(),
});

/** Parsed (output) channel type — defaults applied. */
export type Channel = z.infer<typeof ChannelSchema>;
/** Raw (input) channel type — as stored in JSON. */
export type ChannelInput = z.input<typeof ChannelSchema>;
