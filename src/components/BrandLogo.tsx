interface BrandLogoProps {
  size?: number;
  className?: string;
}

export default function BrandLogo({ size = 36, className = "" }: BrandLogoProps) {
  return (
    <img
      src="/logo.png"
      alt="AutoDM Studio logo"
      width={size}
      height={size}
      className={`shrink-0 rounded-[10px] bg-ink object-cover ${className}`}
    />
  );
}
