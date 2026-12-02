import { CorrespondenceList } from "../correspondence-list";

export const metadata = { title: "Correspondência recebida" };

export default function Page() {
  return <CorrespondenceList preset="recebida" />;
}
