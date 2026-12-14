import Image from "next/image";

/**
 * Logo oficial do MobiFix (círculo escuro com o carro laranja). A imagem é quadrada e sempre é desenhada
 * com largura e altura iguais, então nunca fica distorcida. Use `size` em pixels (múltiplos de 4 ficam mais nítidos).
 */
export function LogoMark({ size = 32, className = "" }: { size?: number; className?: string }) {
  return (
    <Image
      src={size <= 48 ? "/brand/logo-96.png" : "/brand/logo.png"}
      alt=""
      aria-hidden
      width={size}
      height={size}
      unoptimized
      className={`shrink-0 rounded-full ${className}`}
    />
  );
}
