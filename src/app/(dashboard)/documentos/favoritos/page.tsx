import { Suspense } from "react";
import { DocumentsList } from "../documents-list";

export const metadata = { title: "Favoritos" };

export default function FavoritosPage() {
  return <Suspense><DocumentsList mode="favoritos" /></Suspense>;
}
