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
          className="object-contain rounded-md"
        />
      </div>
      <div className="text-sm max-w-2xl space-y-4 leading-relaxed">
        <p className="text-sm text-gray-800 dark:text-gray-200">
          If you get an advisory signal x, we can think of the true value as somewhere near x — but with decreasing likelihood the farther you go from x.
        </p>
        <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700">
          <p className="font-semibold text-gray-900 dark:text-white mb-3">
            Here&apos;s what that means in practice:
          </p>
          <ul className="list-disc list-outside pl-6 text-left space-y-2 text-gray-700 dark:text-gray-300">
            <li><span className="font-medium">68%</span>  chance the signal falls within 1 standard deviation</li>
            <li><span className="font-medium">95%</span> chance it&apos;s within 2 standard deviations</li>
            <li><span className="font-medium">99.7%</span> chance it&apos;s within 3 standard deviations</li>
          </ul>
        </div>
      </div>
    </div>
  );
};

export default DiagramWithCaption;
