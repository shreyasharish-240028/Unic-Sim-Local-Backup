"use client";

import React from "react";

const MarketShareFormula: React.FC = () => {
  return (
   <div className="text-center">
  <p className="mx-auto w-fit text-lg italic font-serif text-gray-800 bg-gray-50 px-4 py-2 rounded-lg shadow-sm">
      R(F<sub>1,t</sub> , F<sub>2,t</sub> ) = M exp(-α [(F<sub>1,t</sub> - F<sub>1</sub><sup>*</sup>)<sup> 2</sup> + (F<sub>2,t</sub> - F<sub>2</sub><sup>*</sup>)<sup> 2</sup>])
  </p>
  <p className="text-center mt-2 text-gray-700 font-serif italic">
    Where M = 8
  </p>
</div>

  );
};

export default MarketShareFormula;