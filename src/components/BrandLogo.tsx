interface BrandLogoProps {
  size?: number;
  className?: string;
  priority?: boolean;
}

export default function BrandLogo({
  size = 36,
  className = "",
  priority = false,
}: BrandLogoProps) {
  return (
    <img
      src="/logo.png"
      alt="cylrcDM Studio logo"
      width={size}
      height={size}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      fetchPriority={priority ? "high" : "auto"}
      className={`shrink-0 bg-transparent object-contain ${className}`}
    />
  );
}
