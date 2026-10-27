/** @type {import('next').NextConfig} */
const nextConfig = {
  devIndicators: false,
  /* 本地验收脚本用 127.0.0.1 访问，dev 的 HMR 默认会被跨源拦掉，
     表现是页面能出、点了没反应 —— 把它放行。 */
  allowedDevOrigins: ['127.0.0.1', 'localhost'],
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
}

export default nextConfig
