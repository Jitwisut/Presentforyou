import HtmlLang from "@/components/HtmlLang";

export default function EnglishLayout({ children }: LayoutProps<"/en">) {
  return <div lang="en" className="flex flex-1 flex-col"><HtmlLang lang="en" />{children}</div>;
}
