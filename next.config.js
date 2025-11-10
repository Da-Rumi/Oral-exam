/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  
  // Explicitly disable Turbopack
  experimental: {
    turbo: false
  },
  
  // Force webpack
  webpack: (config, { isServer }) => {
    // Handle Firebase's use of Node.js modules
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        fs: false,
        net: false,
        tls: false,
        crypto: require.resolve('crypto-browserify'),
        stream: require.resolve('stream-browserify'),
        buffer: require.resolve('buffer/'),
        util: require.resolve('util/')
      };
    }
    return config;
  },
  
  // Add polyfills for Node.js modules
  transpilePackages: [
    '@firebase/firestore',
    '@firebase/auth',
    '@firebase/app',
    '@firebase/util'
  ]
};

module.exports = nextConfig;
