import { redirect } from "next/navigation";

/** The tour now lives on the home page. Old links to /demo land on it. */
export default function DemoPage() {
    redirect("/#how-it-works");
}
