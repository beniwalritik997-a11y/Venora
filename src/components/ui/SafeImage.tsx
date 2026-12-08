"use client";

import React, { useState } from "react";
import { SPACE_FALLBACK_IMAGES } from "@/lib/constants";

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  spaceType?: string;
}

export function SafeImage({ src, alt, spaceType = "OFFICE", className, ...rest }: SafeImageProps) {
  const fallback = SPACE_FALLBACK_IMAGES[spaceType] || "/images/spaces/office.svg";
  const [imgSrc, setImgSrc] = useState<string>(typeof src === "string" && src.length > 0 ? src : fallback);

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imgSrc}
      alt={alt || "Venora commercial space"}
      onError={() => {
        if (imgSrc !== fallback) setImgSrc(fallback);
      }}
      className={className}
      {...rest}
    />
  );
}
