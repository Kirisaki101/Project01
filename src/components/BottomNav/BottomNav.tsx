import { useNavigate, useLocation } from "react-router-dom";
import HomeIcon from "@/assets/home.svg";
import ProductsIcon from "@/assets/products.svg";
import SpecialIcon from "@/assets/special.svg";
import MoreIcon from "@/assets/more.svg";

const navItems = [
  { id: "home", icon: HomeIcon, label: "Home", path: "/" },
  { id: "products", icon: ProductsIcon, label: "Products", path: "/products" },
  { id: "special", icon: SpecialIcon, label: "Special", path: "/special" },
  { id: "more", icon: MoreIcon, label: "More", path: "/more" },
];

export default function BottomNav() {
  const navigate = useNavigate();
  const location = useLocation();
  
  const getActiveItem = () => {
    const active = navItems.find(item => location.pathname === item.path);
    return active?.id || "home";
  };
  
  const activeItem = getActiveItem();

  return (
    <nav className="fixed bottom-0 left-0 right-0 bg-surface-white border-t border-surface-dark px-4 py-3 z-50">
      <div className="flex items-center justify-between">
        {navItems.map((item) => (
          <button
            key={item.id}
            onClick={() => navigate(item.path)}
            className={`flex flex-col items-center gap-1 px-4 py-1 rounded-xl transition-all flex-1`}
          >
            <div className={`w-12 h-8 rounded-full flex items-center justify-center ${
              activeItem === item.id ? "bg-brand-primary-light" : ""
            }`}>
              <img
                src={item.icon}
                alt={item.label}
                className={`w-8 h-4 ${activeItem === item.id ? "text-brand-primary" : "text-primary"}`}
              />
            </div>
            <span className={`font-caption ${activeItem === item.id ? "text-brand-primary" : "text-primary"}`}>
              {item.label}
            </span>
          </button>
        ))}
      </div>
    </nav>
  );
}
