// Content collections — CABLE VIVO
// Esquema Zod obligatorio (ESTUDIO §1 paso 7): un artículo sin estos campos
// FALLA el build. `draft: true` o `humanApproved: false` lo excluyen del
// build público: nada sin APTO técnico + aprobación de Felipe por nombre
// exacto llega a dist/.
import { defineCollection, z } from 'astro:content';

const articulos = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string().max(60, 'title ≤ 60 caracteres'),
    description: z.string().max(155, 'meta ≤ 155 caracteres'),
    pubDate: z.date(),
    updatedDate: z.date().optional(),
    // Orden de publicación (auditoría técnica, 10 dic 2026): 1 = pieza 1
    // (caída de tensión), 2 = cuántos paneles, 3 = contactor, 4 =
    // diferencial-lluvia, 5 = automático, 6 = bomba, 7 = cuánto cuesta,
    // 8 = subsidios. Sin él, `getCollection` ordena por el sistema de
    // archivos y el anterior/siguiente cambia entre builds. Opcional
    // para no romper borradores viejos: sin `orden` va al final.
    orden: z.number().int().min(1).optional(),
    author: z.string().default('Felipe, ingeniero eléctrico (CABLE VIVO)'),
    category: z.enum(['fallas', 'componentes', 'plc-automatizacion', 'energia-solar', 'instalaciones']),
    keywords: z.array(z.string()).default([]),
    calculator: z.string().optional(),
    // FAQ visible del artículo (texto exacto del §2), para el schema
    // FAQPage. Solo la solar lo trae en frontmatter: la pieza 1 sigue con
    // su FAQ hardcodeada en [...slug].astro como fallback.
    faq: z
      .array(z.object({ q: z.string(), a: z.string() }))
      .optional(),
    draft: z.boolean().default(false),
    humanApproved: z.boolean().default(false),
  }),
});

export const collections = { articulos };
