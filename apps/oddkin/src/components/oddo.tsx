import Image from "next/image";

export type OddoForm = "cloud" | "butter";

const SRC: Record<OddoForm, { src: string; alt: string }> = {
  cloud: { src: "/oddo/cloud.png", alt: "云头偶朵：捂着胸口，心事的光从指缝漏出来" },
  butter: { src: "/oddo/butter.png", alt: "黄油偶朵：把发光的小心藏在身后" },
};

export function Oddo({ form, size = 200, flip = false, priority = false, className }: { form: OddoForm; size?: number; flip?: boolean; priority?: boolean; className?: string }) {
  const s = SRC[form];
  return (
    <Image
      src={s.src}
      alt={s.alt}
      width={size}
      height={size}
      priority={priority}
      className={`pointer-events-none select-none object-contain drop-shadow-[0_18px_24px_rgb(120_80_40/0.18)] ${className ?? ""}`}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
    />
  );
}
