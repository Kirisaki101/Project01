import PlusIcon from "@/assets/plus.svg";
import BananasImage from "@/assets/bananas-52311d.png";
import OrangesImage from "@/assets/oranges-329941.png";
import MangosImage from "@/assets/mangos-2f4169.png";
import WatermelonImage from "@/assets/watermelon-3a86ab.png";

const products = [
  { id: 1, image: BananasImage, name: "Avocado", price: "$2.5 / ea" },
  { id: 2, image: OrangesImage, name: "Wholemeal Bread", price: "$2.50 / ea" },
  { id: 3, image: MangosImage, name: "Fresh Milk", price: "$3.99 / lt" },
  { id: 4, image: WatermelonImage, name: "Eggs", price: "$4.20 / dz" },
];

export default function PopularProducts() {
  return (
    <div className="px-4 pb-24">
      <h2 className="font-h2 text-primary mb-4">Popular</h2>
      <div className="grid grid-cols-2 gap-3">
        {products.map((product) => (
          <div key={product.id} className="bg-surface-white rounded-xl overflow-hidden shadow-sm">
            <div className="w-full h-[120px] bg-cover bg-center" style={{ backgroundImage: `url(${product.image})` }} />
            <div className="p-4">
              <h3 className="font-title text-primary mb-1">{product.name}</h3>
              <div className="flex items-center justify-between">
                <span className="font-body-large text-primary">{product.price}</span>
                <button className="w-8 h-8 rounded-full bg-brand-primary flex items-center justify-center">
                  <img src={PlusIcon} alt="Add" className="w-5 h-5 text-invert" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
