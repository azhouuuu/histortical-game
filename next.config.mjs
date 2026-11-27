/** @type {import('next').NextConfig} */
const nextConfig = {
  /* 导出静态站点：npm run build 产出 out/，一堆 html + js + 图片，
     扔给 Nginx / CDN 就能直接用，不需要 Node 进程。
     代价：npm start（next start）不再可用，本地预览改用任意静态服务器。 */
  output: 'export',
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
