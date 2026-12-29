import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "@/components/providers";
import { Navbar } from "@/components/navbar";
import { Footer } from "@/components/footer";
export const metadata:Metadata={title:"PizzaHub — Fresh local pizza, made easy",description:"Discover local pizza restaurants and order your favourites with PizzaHub."};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="en" suppressHydrationWarning><body><Providers><Navbar/><main>{children}</main><Footer/></Providers></body></html>}
