export const fonts = {
  editorial: {
    label: "Editorial",
    family: 'Georgia, "Times New Roman", serif',
  },
  modern: { label: "Moderna", family: "system-ui, sans-serif" },
  impact: { label: "Impacto", family: 'Impact, "Arial Black", sans-serif' },
  mono: { label: "Monoespaciada", family: "ui-monospace, monospace" },
};
export const transitions = {
  fade: "Fundido",
  slide: "Deslizamiento",
  zoom: "Zoom",
  none: "Sin animación",
};
export function storefront(settings?: Partial<typeof defaults> | null) {
  const values = { ...defaults, ...settings };
  return {
    heroFont: values.heroFont,
    sliderSeconds: values.sliderSeconds,
    transitionMs: values.transitionMs,
    transitionType: values.transitionType,
    address: values.address,
    phone: values.phone,
    taxiPhone: values.taxiPhone,
    email: values.email,
    storePrimary: values.storePrimary,
    storeDark: values.storeDark,
    storeAccent: values.storeAccent,
    mapUrl: values.mapUrl,
  };
}
const defaults = {
  heroFont: "editorial",
  sliderSeconds: 6,
  transitionMs: 500,
  transitionType: "fade",
  address: "",
  phone: "",
  taxiPhone: "",
  email: "",
  storePrimary: "#185b48",
  storeDark: "#152b26",
  storeAccent: "#b8e6cf",
  mapUrl: "",
};
