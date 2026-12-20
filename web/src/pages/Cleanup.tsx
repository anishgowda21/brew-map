import OldLeavesSection from "../components/OldLeavesSection";
import RemovableSection from "../components/RemovableSection";
import SimulateSection from "../components/SimulateSection";

export default function CleanupPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-10 p-6">
      <RemovableSection />
      <SimulateSection />
      <OldLeavesSection />
    </div>
  );
}
