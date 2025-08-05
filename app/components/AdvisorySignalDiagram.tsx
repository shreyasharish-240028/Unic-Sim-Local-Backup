"use client";

import Image from "next/image";
import React from "react";

interface DiagramWithCaptionProps {
  src: string;
  alt?: string;
  containerClassName?: string;
  wrapperClassName?: string;
}

const DiagramWithCaption: React.FC<DiagramWithCaptionProps> = ({
  src,
  alt = "IMAGE",
  containerClassName = "",
  wrapperClassName = "",
}) => {
  return (
    <div className={`flex flex-col items-center ${containerClassName}`}>
      <div className={`relative aspect-[3/2] ${wrapperClassName}`}>
        <Image
          src={src}
          alt={alt}
          fill
          className="object-contain rounded-md shadow-md"
        />
      </div >
      <div className="mt-2 text-base text-gray-900 text-center max-w-md space-y-2">
        <p>
            The signals provided by advisory services are not perfect—they contain noise. This means the signal you receive won&rsquo;t always exactly match the true value of quality or price. However, the noise is limited and predictable. All signals have a standard deviation of 2, which reflects the typical size of the error. Here&rsquo;s what that means in practice:
        </p>
        <ul className="list-disc list-outside pl-6 text-left">
            <li>There&rsquo;s about a 5% chance the signal falls within &plusmn;0.25 units of the true value</li>
            <li>10% chance it&rsquo;s within &plusmn;0.5 units</li>
            <li>19% chance within &plusmn;1 unit</li>
            <li>33% chance within &plusmn;1.5 units</li>
            <li>47% chance within &plusmn;2 units</li>
            <li>60% chance within &plusmn;2.5 units</li>
            <li>70% chance it falls within &plusmn;3 units of the true value</li>
        </ul>
      </div>
    </div>
  );
};

export default DiagramWithCaption;