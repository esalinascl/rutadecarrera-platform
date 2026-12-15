/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // @rcp/shared se importa como fuente TS (ver "main" en su package.json),
  // no como paquete pre-compilado: Next necesita transpilarlo él mismo.
  transpilePackages: ['@rcp/shared'],
  // Las ruedas son páginas estáticas en public/ (Vida y Empleabilidad).
  // Next no sirve index.html de una carpeta de public/ por sí solo.
  async rewrites() {
    return [
      { source: '/ruedadelavida', destination: '/ruedadelavida/index.html' },
      { source: '/ruedadelaempleabilidad', destination: '/ruedadelaempleabilidad/index.html' },
    ];
  },
};

export default nextConfig;
