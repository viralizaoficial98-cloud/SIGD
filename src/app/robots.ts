import type { MetadataRoute } from "next";

/** Plataforma privada: nenhum motor de pesquisa deve indexar o conteúdo. */
export default function robots(): MetadataRoute.Robots {
  return { rules: [{ userAgent: "*", disallow: "/" }] };
}
