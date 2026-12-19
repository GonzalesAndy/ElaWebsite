import Rich from "../Rich";
import Photo from "../Photo";
import type { Locale } from "@/i18n/config";
import { withBase } from "@/lib/basePath";
import { productPhotos, type Product } from "@/lib/products";

type Props = {
  items: { product: Product; name: string }[];
  locale: Locale;
  /** "big": the booking page, all four filling the screen; "small": a smaller tile, e.g. sessions on the journey page. */
  size?: "big" | "small";
};

/** Wide photos with a product's name over them, each leading to that product's page. */
export default function ProductTiles({ items, locale, size = "big" }: Props) {
  return (
    <ul className={`b-tiles b-tiles--${size}`}>
      {items.map(({ product, name }, i) => {
        const photo = productPhotos[product].cover;
        return (
          <li key={product}>
            <a href={withBase(`/${locale}/book/${product}/`)} className="b-tile grade">
              <Photo
                src={photo.src}
                focus={photo.focus}
                priority={size === "big" && i < 2}
                sizes={size === "big" ? "(max-width: 760px) 100vw, 50vw" : "(max-width: 760px) 100vw, 33vw"}
              />
              <span className="b-tile-name">
                <Rich text={name.replace("\n", " ")} />
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
