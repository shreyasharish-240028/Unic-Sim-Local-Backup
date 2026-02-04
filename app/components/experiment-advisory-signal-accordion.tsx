"use client";

import DiagramWithCaption from "@/app/components/AdvisorySignalDiagram";
import NormalDistExplanation from "@/app/components/normal-distribution";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";


 // Accordion shown during signal selection (Normal Distribution + Probability Intervals).

export default function ExperimentSignalSelectionAccordion() {
  return (
    <div className="w-full max-w-3xl mx-auto">
      <Accordion type="single" collapsible defaultValue="graph2" className="w-full">
        <AccordionItem value="graph1" className="w-full">
          <AccordionTrigger className="w-full">
            Normal Distribution of Advisory Signals
          </AccordionTrigger>
          <AccordionContent>
            <NormalDistExplanation />
          </AccordionContent>
        </AccordionItem>
        <AccordionItem value="graph2" className="w-full">
          <AccordionTrigger className="w-full">
            Probability Intervals Around a Given Signal (x)
          </AccordionTrigger>
          <AccordionContent>
            <DiagramWithCaption
              src="/images/ProbabilityofSignals.png"
              alt="Probability Intervals Around a Given Signal (x)"
              containerClassName="mb-6 w-full"
              wrapperClassName="w-full"
            />
          </AccordionContent>
        </AccordionItem>
      </Accordion>
    </div>
  );
}
