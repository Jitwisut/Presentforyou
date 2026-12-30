import manifest from "@/app/manifest";

/**
 * For the person who was given a tree: an icon that opens that tree, not the home page. On iPhone the installed app
 * starts empty, so without this it would not know which tree to show. components/grow/WaterReminder points to it.
 */
export async function GET(_req: Request, { params }: RouteContext<"/g/[slug]/app.webmanifest">) {
  const { slug } = await params;
  if (!/^[\w-]{4,80}$/.test(slug)) return new Response(null, { status: 404 });
  return Response.json(
    { ...manifest(), id: `/g/${slug}`, start_url: `/g/${slug}`, name: "ต้นไม้ของเรา", short_name: "ต้นไม้ของเรา", description: "ต้นไม้ที่โตเมื่อรดน้ำครบทั้งสองคน" },
    { headers: { "Content-Type": "application/manifest+json", "X-Robots-Tag": "noindex" } },
  );
}
