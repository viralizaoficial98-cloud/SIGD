import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  images: { unoptimized: true },
  // Plataforma privada: impedir a indexação por motores de pesquisa em todas as respostas.
  // Protocolo e Correspondências unificados: as rotas antigas continuam a funcionar.
  async redirects() {
    const base = "/protocolo-correspondencias";
    return [
      { source: "/protocolo", destination: `${base}?tab=entradas`, permanent: false },
      { source: "/protocolo/entrada", destination: `${base}/novo`, permanent: false },
      { source: "/protocolo/saida", destination: `${base}/novo`, permanent: false },
      { source: "/correspondencias", destination: base, permanent: false },
      { source: "/correspondencias/recebidas", destination: `${base}?tab=recebidas`, permanent: false },
      { source: "/correspondencias/expedidas", destination: `${base}?tab=expedidas`, permanent: false },
      { source: "/correspondencias/:id", destination: `${base}/:id`, permanent: false },
    ];
  },
  async headers() {
    return [{ source: "/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow, noarchive, nosnippet" }] }];
  },
};

export default nextConfig;
