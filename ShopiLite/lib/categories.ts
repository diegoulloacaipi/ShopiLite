// Suggested categories also appear in the product editor before the first sale.
export const suggestedCategories = [
  "alimento para perros",
  "alimento para gatos",
  "juguetes",
  "descanso",
  "comederos",
  "paseo y viaje",
  "higiene",
  "hogar",
  "accesorios",
  "papelería",
];

export function catalogCategory(slug: string) {
  const categories: Record<string, string> = {
    "cama-nube": "descanso",
    "rascador-sisal": "juguetes",
    "plato-salvia": "comederos",
    "pelota-coral": "juguetes",
    "collar-azul": "paseo y viaje",
    "raton-fieltro": "juguetes",
    "transportadora-arena": "paseo y viaje",
    "cepillo-bambu": "higiene",
    "bolso-lona-natural": "accesorios",
    "taza-ceramica": "hogar",
    "vela-aromatica": "hogar",
    "cuaderno-notas": "papelería",
  };
  return Object.hasOwn(categories, slug) ? categories[slug] : "otros";
}
