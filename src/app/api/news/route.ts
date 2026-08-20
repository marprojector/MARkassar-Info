import { getMakassarNews } from "@/src/lib/news";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const requestedLimit = Number(searchParams.get("limit") ?? 6);
  const limit = Number.isFinite(requestedLimit) ? Math.min(Math.max(Math.floor(requestedLimit), 1), 20) : 6;

  try {
    const feed = await getMakassarNews(limit);
    return Response.json(
      { location: "Makassar", ...feed },
      { headers: { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600" } },
    );
  } catch (error) {
    console.error("Makassar news feed failed", error);
    return Response.json(
      { error: "Berita Makassar sedang tidak dapat diambil.", location: "Makassar" },
      { status: 502 },
    );
  }
}
