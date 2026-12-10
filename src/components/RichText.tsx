import Link from "next/link";
import { splitBody } from "@/lib/text";

export function RichText({ body }: { body: string }) {
  return (
    <>
      {splitBody(body).map((c, i) =>
        c.tag ? (
          <Link
            key={i}
            href={`/search?q=${encodeURIComponent("#" + c.tag)}`}
            onClick={(e) => e.stopPropagation()}
            className="font-semibold text-accent hover:underline"
          >
            {c.text}
          </Link>
        ) : (
          <span key={i}>{c.text}</span>
        ),
      )}
    </>
  );
}
