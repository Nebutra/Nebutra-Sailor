import { redirect } from "next/navigation";

/**
 * A fresh project's product app opens on its welcome page, signed in or out.
 * Replace this with a public page of your own, or point it at your home.
 */
export default function RootPage(): never {
  redirect("/welcome");
}
