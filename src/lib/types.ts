export type UserRole = "customer" | "vendor" | "admin";
export type MenuItem = { _id: string; vendorId: string; vendorName?: string; businessName?: string; itemName: string; category: string; description: string; price: number; location: string; images: string[]; status: "pending"|"approved"|"rejected"|"inactive"; isAvailable: boolean; isPremium?: boolean; createdAt: string };
export type OrderStatus = "pending"|"accepted"|"rejected"|"cancelled";
export type Order = { _id: string; itemId: string; itemName: string; itemImage?: string; vendorId: string; vendorName?: string; customerId: string; customerName?: string; deliveryDate: string; deliveryAddress: string; message?: string; status: OrderStatus; statusHistory: {status: OrderStatus; at: string; note?: string}[]; createdAt: string };
