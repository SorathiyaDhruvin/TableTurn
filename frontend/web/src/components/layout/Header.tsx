
import { Utensils } from "lucide-react";
import "../../index.css";


export default function Header() {
  return (
    <header className="flex h-16 items-center justify-between border-b bg-white px-6">
      <div className="flex items-center gap-2">
        <Utensils size={20} />
        <span className="font-semibold">Pind Rasoi Menu</span>
      </div>

      <span className="text-sm text-gray-500">
        Menu Administration
      </span>
    </header>
  );
}
