export default function Watermark({ logo }: { logo?: string | null }) {
  if (!logo) return null;
  return (
    <img
      src={logo}
      alt=""
      aria-hidden="true"
      className="pointer-events-none absolute bottom-3 right-4 h-[72px] w-[72px] select-none object-contain opacity-[0.65] brightness-0 invert drop-shadow-md md:bottom-5 md:right-6 md:h-24 md:w-24"
    />
  );
}
