import Image from 'next/image';

const SIZES = {
  xs: { cls: 'w-8 h-8 rounded-lg', px: 32 },
  sm: { cls: 'w-10 h-10 rounded-xl', px: 40 },
  md: { cls: 'w-14 h-14 rounded-2xl', px: 56 },
  lg: { cls: 'w-20 h-20 rounded-3xl', px: 80 },
  xl: { cls: 'w-24 h-24 rounded-3xl', px: 96 },
} as const;

export default function Logo({ size = 'sm', className = '' }: { size?: keyof typeof SIZES; className?: string }) {
  const { cls, px } = SIZES[size];
  return (
    <Image
      src="/sheikh.png"
      alt="Sh. Maxamednur"
      width={px}
      height={px}
      className={`${cls} shrink-0 shadow-lg object-cover ${className}`}
    />
  );
}
