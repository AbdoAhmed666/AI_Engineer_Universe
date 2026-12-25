/**
 * System section.
 *
 * The retrieval-augmented architecture behind the two retrieval projects,
 * drawn as a diagram. It used to open the page; it now follows the work it
 * explains.
 *
 * The band carries both renderings of the same pipeline data: the SVG
 * schematic always, and the 3D Signal Path drawn over it wherever the
 * device can run it. `SystemVisualization` owns that decision and the
 * schematic never leaves the DOM, so the band degrades to the drawing.
 */

import { SectionContainer, SectionHeading } from "@/components/common";
import { BootInView } from "@/components/motion";
import { SystemSchematic, SystemVisualization } from "@/components/system";

export default function System() {
  return (
    <SectionContainer id="system">
      <SectionHeading
        section="system"
        title="How the Retrieval Systems Work"
        intro="Two of the projects above answer questions from a body of documents. This is the shape they share, stage by stage."
      />

      {/*
        `SystemVisualization` sits inside the BOOT gate rather than around
        it: the gate belongs to the band's place in the page, while the
        scene belongs to the drawing it is laid over. Both locate that
        drawing through the same `[data-boot-anchor]`, and the wrapper's
        `position: relative` makes it the offset parent the overlay is
        measured against.
      */}
      <BootInView>
        <SystemVisualization>
          <SystemSchematic />
        </SystemVisualization>
      </BootInView>
    </SectionContainer>
  );
}
