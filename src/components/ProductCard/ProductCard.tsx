import PlusIcon from "@/assets/plus.svg";

interface ProductCardProps {
  image: string;
  name: string;
  price: string;
}

export default function ProductCard({ image, name, price }: ProductCardProps) {
  return (
    <div className="bg-surface-white rounded-b-lg overflow-hidden shadow-sm">
      <div className="w-full h-[117px] bg-cover bg-center" style={{ backgroundImage: `url(${image})` }} />
      <div className="p-4">
        <h3 className="font-title text-primary mb-2">{name}</h3>
        <div className="flex items-center justify-between">
          <span className="font-body-large text-primary">{price}</span>
          <button className="w-8 h-8 rounded-full bg-brand-primary flex items-center justify-center">
            <img src={PlusIcon} alt="Add" className="w-5 h-5 text-invert" />
          </button>
        </div>
      </div>
    </div>
  );
}
