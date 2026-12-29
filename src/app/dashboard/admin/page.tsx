import {requireRole} from "@/lib/session";import {Dashboard} from "@/components/dashboard";export default async function Page(){await requireRole("admin");return <Dashboard role="admin"/>}
