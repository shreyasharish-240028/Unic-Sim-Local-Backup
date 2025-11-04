"use client";

import React from "react";

const MarketShareFormula: React.FC = () => {
  return (
   <div className="text-center">
  <p className="mx-auto w-fit text-lg italic font-serif text-gray-800 bg-gray-50 px-4 py-2 rounded-lg shadow-sm">
      Revenue = M<sub>k</sub>.exp^(-β(P<sub>k</sub>-P<sub>k</sub><sup>*</sup>)<sup> 2</sup>-β(Q<sub>k</sub>-Q<sub>k</sub><sup>*</sup>)<sup> 2</sup>)
  </p>
  <p className="text-center mt-2 text-gray-700 font-serif italic">
    Where M<sub>1</sub> = 7 and M<sub>2</sub> = 4
  </p>
</div>

  );
};

export default MarketShareFormula;