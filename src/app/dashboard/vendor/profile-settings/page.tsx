import {requireRole} from "@/lib/session";import {redirect} from "next/navigation";export default async function Page(){await requireRole("vendor");redirect("/profile-settings")}
