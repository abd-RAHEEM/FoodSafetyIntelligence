"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import RestaurantMap from "@/components/restaurant-map";
import RoleWorkspace from "@/components/role-workspaces";

type AppRole = "Diner" | "Restaurant owner" | "Food safety official";

export default function Home() {
  const router = useRouter();
  const [role, setRole] = useState<AppRole>("Diner");
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  const chooseRole = (nextRole: AppRole) => {
    setRole(nextRole);
    setRoleMenuOpen(false);
  };

  return <main className="foodtrust-app-shell">
    <header className="map-app-header">
      <Link className="map-brand" href="/" aria-label="Food Safety Intelligence home">
        <span className="map-brand-mark" aria-hidden="true">F</span>
        <span>Food Safety Intelligence</span>
      </Link>
      <div className="header-location"><span aria-hidden="true">⌖</span> Hyderabad</div>
      <div className="role-menu-wrap">
        <button className="role-menu-trigger" aria-haspopup="menu" aria-expanded={roleMenuOpen} onClick={() => setRoleMenuOpen((open) => !open)}>
          <span className="role-menu-avatar">{role === "Diner" ? "D" : role === "Restaurant owner" ? "R" : "F"}</span>
          <span><small>VIEWING AS</small><strong>{role}</strong></span>
          <span className="role-menu-chevron" aria-hidden="true">⌄</span>
        </button>
        {roleMenuOpen && <div className="role-menu" role="menu" aria-label="Choose workspace">
          {(["Diner", "Restaurant owner", "Food safety official"] as const).map((option) => <button key={option} role="menuitem" className={role === option ? "active" : ""} onClick={() => chooseRole(option)}>
            <span className="role-menu-item-icon">{option === "Diner" ? "⌖" : option === "Restaurant owner" ? "▦" : "✓"}</span>
            <span><strong>{option}</strong><small>{option === "Diner" ? "Explore the restaurant map" : option === "Restaurant owner" ? "Choose a restaurant workspace" : "Manage inspection records"}</small></span>
            {role === option && <span className="role-menu-check">✓</span>}
          </button>)}
          <p>Demo workspaces · no sign-in required</p>
        </div>}
      </div>
    </header>
    {role === "Diner"
      ? <RestaurantMap onOpenProfile={(id) => router.push(`/restaurant/${encodeURIComponent(id)}`)} />
      : <RoleWorkspace role={role === "Restaurant owner" ? "owner" : "official"} onBack={() => setRole("Diner")} />}
  </main>;
}
