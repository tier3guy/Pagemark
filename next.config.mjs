export default {
  ...(process.env.NEXT_PUBLIC_CLERK_ENABLED === "true" ? {} : { output: "export" }),
  devIndicators: false,
  poweredByHeader: false,
  images: { unoptimized: true },
  experimental: { cpus: 2, optimizePackageImports: ["@hugeicons/core-free-icons", "radix-ui"] },
};
