import { CorrespondenceList } from "../correspondence-list";

export const metadata = { title: "Correspondência expedida" };

export default function Page() {
  return <CorrespondenceList preset="expedida" />;
}
