import { useParams } from "react-router";
import PackageList from "../components/PackageList";
import PackagePane from "../components/PackagePane";

export default function PackagesPage() {
  const id = useParams()["*"] ?? "";
  return (
    <div className="flex h-full min-h-0 flex-col lg:flex-row">
      <PackageList selectedId={id} />
      <PackagePane id={id} />
    </div>
  );
}
