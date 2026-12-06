
import { Outlet } from "react-router-dom";
import Sidebar from "./Sidebar";
import Header from "./Header";

export default function MainLayout() {
  return (
    <div className="flex min-h-screen bg-[#111512]">
      <div className="hidden lg:flex">
        <Sidebar />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <Header />

        <main className="flex-1 px-5 py-7 sm:px-8 lg:px-10">
          <Outlet />
        </main>

        <footer className="border-t border-[#303630] px-8 py-4 text-xs text-[#737D72]">
          ATS-Lens · Resume Intelligence Platform
        </footer>
      </div>
    </div>
  );
}
