import { redirect } from "next/navigation";

export const dynamic = "force-dynamic";

export default function Home() {
  // Arahkan akses pertama kali langsung ke halaman login
  redirect("/login");
}
