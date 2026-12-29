import {requireRole} from "@/lib/session";import {ProfileSettings} from "@/components/profile-settings";export default async function Page(){await requireRole();return <ProfileSettings/>}
