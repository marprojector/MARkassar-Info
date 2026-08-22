import Link from "next/link";

export default function BackToHome() {
  return (
    <Link href="/" className="back-link">
      <span aria-hidden="true">←</span> Beranda
    </Link>
  );
}
