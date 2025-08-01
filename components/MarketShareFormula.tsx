"use client";

import React from "react";

const MarketShareFormula: React.FC = () => {
  return (
    <p className="text-center text-xl font-bold text-indigo-900 dark:text-indigo-50">
      Market Share = M<sub>k</sub>.exp(-α<sub>k</sub>(P<sub>k</sub>-P<sub>k</sub><sup>*</sup>)<sup>2</sup>-β<sub>k</sub>(Q<sub>k</sub>-Q<sub>k</sub><sup>*</sup>)<sup>2</sup>)
    </p>
  );
};

export default MarketShareFormula;