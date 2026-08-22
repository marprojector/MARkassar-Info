import Image from "next/image";
import Link from "next/link";

export type CardPlace = {
  id: string;
  type: "wisata" | "kuliner";
  name: string;
  category: string;
  summary: string;
  description: string;
  address: string;
  image: string;
};

export default function PlaceCard({ place }: { place: CardPlace }) {
  const href = `/tempat/${encodeURIComponent(place.id)}`;
  return (
    <article className="entity-card">
      <Link href={href} className="entity-media" aria-label={place.name}>
        {place.image ? (
          <Image src={place.image} alt={place.name} fill sizes="(max-width: 600px) 100vw, 360px" className="entity-img" />
        ) : (
          <span className="entity-media-fallback">MARkassar</span>
        )}
        <span className="entity-tag">{place.type === "kuliner" ? "Kuliner" : "Wisata"}</span>
      </Link>
      <div className="entity-body">
        {place.category && <p className="entity-cat">{place.category}</p>}
        <h3>
          <Link href={href}>{place.name}</Link>
        </h3>
        <p className="entity-summary">{place.summary || place.description.slice(0, 120)}</p>
        {place.address && <p className="entity-address">{place.address}</p>}
      </div>
    </article>
  );
}
