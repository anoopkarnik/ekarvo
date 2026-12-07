"use client";

import { SpatialStage3D } from "./SpatialStage3D";

interface ProductsAmbientStageProps {
  className?: string;
  intensity?: "hero" | "surfaces";
  mouseX?: number;
  mouseY?: number;
}

/**
 * 3D spatial wave, orbital curve, and luminous particle backdrop for /landing/products.
 */
export function ProductsAmbientStage({
  className,
  intensity = "hero",
  mouseX = 0,
  mouseY = 0,
}: ProductsAmbientStageProps) {
  return (
    <SpatialStage3D
      variant={intensity === "hero" ? "products-hero" : "products-surfaces"}
      className={className}
      mouseX={mouseX}
      mouseY={mouseY}
    />
  );
}
