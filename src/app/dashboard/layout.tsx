import {requireRole} from "@/lib/session";
export default async function DashboardLayout({children}:{children:React.ReactNode}){await requireRole();return children;}
