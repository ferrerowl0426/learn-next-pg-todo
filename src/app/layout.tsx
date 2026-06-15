import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

// layout.tsx 是整个网站的“外壳”。
// 你可以把它理解成所有页面共同使用的父组件。
//
// 首页 / 会放进这里的 children。
// 历史页 /history 也会放进这里的 children。

// Geist 是 Next.js 模板默认使用的字体。
// variable 的作用是把字体保存成 CSS 变量，后面可以在 globals.css 或 Tailwind 中使用。
const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// metadata 会被 Next.js 自动转换成 HTML 的 <title> 和 <meta>。
// 也就是说，这里控制浏览器标签页标题和页面描述。
export const metadata: Metadata = {
  title: "To Do List 全栈示例",
  description: "使用 Next.js + Node.js API 构建的简单待办事项应用",
};

export default function RootLayout({
  children,
}: Readonly<{
  // children 表示“当前正在显示的页面内容”。
  // 比如访问首页时，children 就是 page.tsx。
  // 访问 /history 时，children 就是 history/page.tsx。
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
