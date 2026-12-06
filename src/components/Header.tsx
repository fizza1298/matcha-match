import { Calendar, Heart, MapPin, User } from "lucide-react";
import { Link, NavLink } from "react-router-dom";
import logo from "@/logo.png";

const links = [
  { to: "/home", label: "Discover", icon: MapPin },
  { to: "/favorites", label: "Favorites", icon: Heart },
  { to: "/calendar", label: "Calendar", icon: Calendar },
];

export default function Header() {
  return (
    <header className="border-b border-[#dce5d6] bg-[#f7f8ef] text-[#253b2d]">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-5 px-5 py-3 sm:px-8">
        <Link to="/" className="inline-flex items-center gap-2 font-cute text-2xl font-semibold">
          <img src={logo} alt="" className="size-10 object-contain" />
          Matcha Match
        </Link>
        <nav aria-label="Main navigation" className="order-last flex w-full flex-wrap gap-1 pt-2 sm:order-none sm:w-auto sm:pt-0">
          {links.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) =>
              `inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium hover:bg-[#e9f0df] ${isActive ? "bg-[#dce9ce]" : ""}`
            }>
              <Icon size={16} /> {label}
            </NavLink>
          ))}
        </nav>
        <Link to="/auth" aria-label="Local profile" className="rounded-full border border-[#c9d9c3] p-2.5 hover:bg-[#e9f0df]">
          <User size={18} />
        </Link>
      </div>
    </header>
  );
}
