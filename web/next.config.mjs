/** @type {import('next').NextConfig} */
const nextConfig = {
  async redirects() {
    return [{ source: "/findings", destination: "/explore", permanent: true }];
  },
  webpack: (config, { isServer }) => {
    if (isServer) {
      config.externals = [...(config.externals || []), "onnxruntime-web"];
    }
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      path: false,
      crypto: false,
    };
    return config;
  },
};

export default nextConfig;
