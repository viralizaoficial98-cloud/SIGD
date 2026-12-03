import { Suspense } from "react";
import { ProfileView } from "./profile-view";

export const metadata = { title: "Meu Perfil" };

export default function MeuPerfilPage() {
  return <Suspense><ProfileView /></Suspense>;
}
