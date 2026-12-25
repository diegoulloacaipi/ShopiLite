import { z } from "zod";
export const footerSchema = z.object({
  message: z.string().trim().max(240),
  hours: z.string().trim().max(160),
  note: z.string().trim().max(180),
  background: z.string().regex(/^#[0-9a-f]{6}$/i),
  showLogo: z.boolean(),
  showAdmin: z.boolean(),
  links: z
    .array(
      z.object({
        label: z
          .string()
          .trim()
          .min(1, "Escribe el nombre del enlace.")
          .max(40),
        url: z
          .string()
          .trim()
          .max(2048)
          .url("Revisa el enlace del pie de página.")
          .regex(/^https:\/\//i, "Usa enlaces HTTPS en el pie de página."),
      }),
    )
    .max(5),
});
export type FooterSettings = z.infer<typeof footerSchema>;
export function readFooter(
  value: unknown,
  background = "#152b26",
): FooterSettings {
  const result = footerSchema.safeParse(value);
  return result.success
    ? result.data
    : {
        message: "",
        hours: "",
        note: "Precios en pesos chilenos (CLP).",
        background,
        showLogo: true,
        showAdmin: true,
        links: [],
      };
}
