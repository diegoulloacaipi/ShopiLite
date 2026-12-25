"use client";
import { createContext, useContext } from "react";
import { Leaf } from "lucide-react";
const BrandContext = createContext({ name: "ShopiLite", logo: "" });
export function Brand() {
  const { name, logo } = useContext(BrandContext);
  return (
    <>
      {logo ? (
        <img
          src={logo}
          alt=""
          className="h-10 w-10 shrink-0 rounded-lg bg-white object-contain"
        />
      ) : (
        <span className="btn-primary !p-2">
          <Leaf size={22} />
        </span>
      )}
      <span className="truncate">{name}</span>
    </>
  );
}

export function BrandProvider(
  props: React.ComponentProps<typeof BrandContext.Provider>,
) {
  return <BrandContext.Provider {...props} />;
}
