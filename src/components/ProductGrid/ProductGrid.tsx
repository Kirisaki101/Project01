import ProductCard from "@/components/ProductCard/ProductCard";
import BananasImage from "@/assets/bananas-52311d.png";
import OrangesImage from "@/assets/oranges-329941.png";
import MangosImage from "@/assets/mangos-2f4169.png";
import WatermelonImage from "@/assets/watermelon-3a86ab.png";
import StrawberriesImage from "@/assets/strawberries-271c29.png";
import KiwiImage from "@/assets/kiwi-7590dc.png";

const products = [
  { id: 1, image: BananasImage, name: "Bananas", price: "$3.55 / kg" },
  { id: 2, image: OrangesImage, name: "Oranges", price: "$3.95 / kg" },
  { id: 3, image: KiwiImage, name: "Kiwi Fruit", price: "$2.25 / ea" },
  { id: 4, image: StrawberriesImage, name: "Strawberries", price: "$15.90 / kg" },
  { id: 5, image: WatermelonImage, name: "Watermelons", price: "$6.35 / ea" },
  { id: 6, image: MangosImage, name: "Mangos", price: "$15.90 / kg" },
];

export default function ProductGrid() {
  return (
    <div className="px-4 pb-24">
      <div className="grid grid-cols-2 gap-2">
        {products.map((product) => (
          <ProductCard
            key={product.id}
            image={product.image}
            name={product.name}
            price={product.price}
          />
        ))}
      </div>
    </div>
  );
}
