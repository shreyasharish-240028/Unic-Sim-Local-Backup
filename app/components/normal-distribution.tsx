import React from "react";
import Image from "next/image";

const NormalDistExplanation: React.FC = () => {
  return (
    <div className="flex flex-col items-center w-full max-w-3xl mx-auto text-gray-800">
      <div className="w-full mb-6">
        <Image
          src="/images/NormalDist.png"
          alt="Normal Distribution"
          width={800}
          height={450}
          className="rounded-lg object-contain w-full h-auto"
        />
      </div>

      <div className="space-y-6 leading-relaxed text-sm text-gray-700 dark:text-gray-300 max-w-2xl">
        <section>
          <h2 className="font-semibold text-sm mb-2">
            1. What is a Normal Distribution?
          </h2>
          
          <p>
            A <strong>normal distribution</strong> (also called a <em>bell curve</em>) is a way
            to describe uncertainty. Most values are close to the <strong>true or ideal
            value</strong> (the mean), and fewer are farther away.
          </p>
          <p className="mt-2">
            In our experiment:
          </p>
          <ul className="list-disc list-inside mt-1 text-left">
            <li>
              The true ideal value represents the <strong>actual best price or quality</strong>
              in the market.
            </li>
            <li>
              Each advisory signal you receive is a <strong>random draw</strong> from this
              distribution.
            </li>
          </ul>
          <p className="mt-2">
            That means some signals will be very close to the true value, and
            some will be a bit off — just like in the real world, where advice
            or data can be noisy.
          </p>
        </section>

        <section>
          <h2 className="font-semibold text-sm mb-2">
            2. Example: Mean = 50, Standard Deviation = 2
          </h2>
          <p>
            Let&apos;s imagine the ideal market value (mean) is <strong>50</strong>,
            and the uncertainty (standard deviation) is <strong>2</strong>.
            Most of the advisory signals will fall near 50 — for example, 49,
            50, 51 — while fewer will be far away, such as 46 or 54.
          </p>
          <p className="mt-2">
            The figure above shows:
          </p>
          <ul className="list-disc list-inside mt-1 text-left">
            <li>The <strong>mean (μ = 50)</strong> at the center</li>
            <li>
              The <strong>spread</strong> of likely signals (±1&sigma;, ±2&sigma;, ±3&sigma;
              intervals)
            </li>
          </ul>
        </section>

        
      </div>
    </div>
  );
};

export default NormalDistExplanation;
