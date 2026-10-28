import { redirect } from "next/navigation";

export default function Home() {
  // Arahkan akses pertama kali langsung ke halaman login
  redirect("/login");
}
