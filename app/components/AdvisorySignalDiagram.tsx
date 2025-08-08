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
      <div className="mt-6 text-sm text-gray-700 dark:text-gray-300 text-center max-w-2xl space-y-4 leading-relaxed">
        <p className="font-medium text-gray-800 dark:text-gray-200">
          The signals provided by advisory services are not perfect—they contain noise. This means the signal you receive won&rsquo;t always exactly match the true value of quality or price. However, the noise is limited and predictable. All signals have a standard deviation of 2, which reflects the typical size of the error.
        </p>
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <p className="font-semibold text-gray-900 dark:text-white mb-3">
            Here&rsquo;s what that means in practice:
          </p>
          <ul className="list-disc list-outside pl-6 text-left space-y-2 text-gray-700 dark:text-gray-300">
            <li><span className="font-medium">±0.25 units:</span> 5% chance the signal falls within this range</li>
            <li><span className="font-medium">±0.5 units:</span> 10% chance it&rsquo;s within this range</li>
            <li><span className="font-medium">±1 unit:</span> 19% chance within this range</li>
            <li><span className="font-medium">±1.5 units:</span> 33% chance within this range</li>
            <li><span className="font-medium">±2 units:</span> 47% chance within this range</li>
            <li><span className="font-medium">±2.5 units:</span> 60% chance within this range</li>
            <li><span className="font-medium">±3 units:</span> 70% chance it falls within this range</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default DiagramWithCaption;