import Image from "next/image";

export function BrandLogo({
  storeName = "SWAG District",
  logoUrl,
  className = "",
}: {
  storeName?: string;
  logoUrl?: string;
  className?: string;
}) {
  const isSuppliedDefaultLogo = !logoUrl;
  const logoClassName = [
    "w-auto",
    "object-contain",
    isSuppliedDefaultLogo ? "store-logo-image" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <Image
      src={logoUrl || "/brand/swag-district-logo.webp"}
      alt={`${storeName} logo`}
      width={120}
      height={96}
      unoptimized
      className={logoClassName}
    />
  );
}
